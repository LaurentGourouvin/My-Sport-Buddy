#!/usr/bin/env node
/**
 * Converts the ANSES Ciqual table (tab-separated export, French version) into the compact JSON
 * file the API seeds its ingredient table from.
 *
 * Usage: node apps/api/scripts/import-ciqual.mjs <CIQUAL2025_FR_*.csv> [version]
 *
 * Source: Anses, Table de composition nutritionnelle des aliments Ciqual (https://ciqual.anses.fr),
 * Licence Ouverte / Etalab 2.0. A copy is mirrored by Open Food Facts in
 * openfoodfacts-server/external-data/ciqual/ciqual/.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [input, version = '2025'] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node import-ciqual.mjs <CIQUAL_FR.csv> [version]');
  process.exit(1);
}

/** Minimal TSV parser that supports double-quoted fields spanning several lines. */
function parseTsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === '\t') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/** Ciqual values: "12,3", "traces", "< 0,5", "-" (missing). */
function num(raw) {
  const v = (raw ?? '').trim();
  if (v === '' || v === '-') return null;
  if (v.toLowerCase() === 'traces' || v.startsWith('<')) return 0;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
}

const [header, ...rows] = parseTsv(readFileSync(input, 'utf8'));
const col = (label) => {
  const i = header.findIndex((h) => h.replace(/\s+/g, ' ').startsWith(label));
  if (i === -1) throw new Error(`Column not found: ${label}`);
  return i;
};
const C = {
  group: col('alim_grp_code'),
  groupName: col('alim_grp_nom_fr'),
  code: col('alim_code'),
  name: col('alim_nom_fr'),
  kcal: col('Energie, Règlement UE N° 1169 2011 (kcal'),
  protein: col('Protéines, N x facteur de Jones'),
  carbs: col('Glucides'),
  fat: col('Lipides'),
  fiber: col('Fibres alimentaires'),
};

// Infant food (11) and the generic "average" placeholders (00) are not useful for recipes.
const EXCLUDED_GROUPS = new Set(['00', '11']);
const groups = {};
const foods = [];
for (const r of rows) {
  const group = r[C.group];
  if (EXCLUDED_GROUPS.has(group)) continue;
  const kcal = num(r[C.kcal]);
  const protein = num(r[C.protein]);
  if (kcal === null || protein === null) continue; // unusable without energy and protein
  groups[group] = r[C.groupName];
  // [code, name, group, kcal, protein, carbs, fat, fiber] per 100 g
  foods.push([
    Number(r[C.code]), r[C.name].trim(), group,
    kcal, protein, num(r[C.carbs]) ?? 0, num(r[C.fat]) ?? 0, num(r[C.fiber]) ?? 0,
  ]);
}
foods.sort((a, b) => a[0] - b[0]);

const out = join(dirname(fileURLToPath(import.meta.url)), '../src/infrastructure/data/ciqual.json');
writeFileSync(out, JSON.stringify({
  source: `Anses. ${version}. Table de composition nutritionnelle des aliments Ciqual. https://ciqual.anses.fr`,
  licence: 'Licence Ouverte / Etalab 2.0',
  version,
  columns: ['code', 'name', 'group', 'kcal', 'protein', 'carbs', 'fat', 'fiber'],
  groups,
  foods,
}) + '\n');
console.log(`${foods.length} foods written to ${out}`);
