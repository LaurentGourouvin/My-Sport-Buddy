#!/usr/bin/env node
/**
 * Converts the ANSES Ciqual table (tab-separated export, French version) into the compact JSON
 * file the API seeds its ingredient table from.
 *
 * Usage: node apps/api/scripts/import-ciqual.mjs <CIQUAL2025_FR_*.csv> [--en=<CIQUAL2025_ENG_*.csv>] [version]
 *
 * With --en, the English names of foods and groups are added (used by the English and Italian interfaces).
 *
 * Source: Anses, Table de composition nutritionnelle des aliments Ciqual (https://ciqual.anses.fr),
 * Licence Ouverte / Etalab 2.0. A copy is mirrored by Open Food Facts in
 * openfoodfacts-server/external-data/ciqual/ciqual/.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const enArg = args.find((a) => a.startsWith('--en='));
const [input, version = '2025'] = args.filter((a) => a !== enArg);
if (!input) {
  console.error('Usage: node import-ciqual.mjs <CIQUAL_FR.csv> [--en=<CIQUAL_ENG.csv>] [version]');
  process.exit(1);
}

/** Minimal TSV parser that supports double-quoted fields spanning several lines. */
function parseTsv(text) {
  const state = { rows: [], row: [], field: '', quoted: false };
  const endField = () => { state.row.push(state.field); state.field = ''; };
  const endRow = () => {
    endField();
    if (state.row.some((f) => f !== '')) state.rows.push(state.row);
    state.row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (state.quoted) i = readQuoted(state, text, i);
    else if (c === '"' && state.field === '') state.quoted = true;
    else if (c === '\t') endField();
    else if (c === '\n') endRow();
    else if (c !== '\r') state.field += c;
  }
  if (state.field !== '' || state.row.length) endRow();
  return state.rows;
}

/** Handles one character inside a quoted field; returns the index of the last character consumed. */
function readQuoted(state, text, i) {
  if (text[i] !== '"') state.field += text[i];
  else if (text[i + 1] === '"') { state.field += '"'; return i + 1; }
  else state.quoted = false;
  return i;
}

/** Ciqual values: "12,3", "traces", "< 0,5", "-" (missing). */
function num(raw) {
  const v = (raw ?? '').trim();
  if (v === '' || v === '-') return null;
  if (v.toLowerCase() === 'traces' || v.startsWith('<')) return 0;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
}

/** English names by Ciqual code (foods) and group code, from the English export of the same version. */
function readEnglish(path) {
  const names = new Map();
  const groups = {};
  if (!path) return { names, groups };
  const [h, ...r] = parseTsv(readFileSync(path, 'utf8'));
  const at = (label) => h.findIndex((x) => x.startsWith(label));
  const [code, name, group, groupName] = ['alim_code', 'alim_nom_eng', 'alim_grp_code', 'alim_grp_nom_eng'].map(at);
  for (const row of r) {
    names.set(Number(row[code]), row[name].trim());
    groups[row[group]] = row[groupName];
  }
  return { names, groups };
}
const english = readEnglish(enArg?.slice('--en='.length));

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
const groupsEn = {};
const foods = [];
for (const r of rows) {
  const group = r[C.group];
  if (EXCLUDED_GROUPS.has(group)) continue;
  const kcal = num(r[C.kcal]);
  const protein = num(r[C.protein]);
  if (kcal === null || protein === null) continue; // unusable without energy and protein
  groups[group] = r[C.groupName];
  if (english.groups[group]) groupsEn[group] = english.groups[group];
  const code = Number(r[C.code]);
  // [code, name, group, kcal, protein, carbs, fat, fiber, nameEn] per 100 g
  foods.push([
    code, r[C.name].trim(), group,
    kcal, protein, num(r[C.carbs]) ?? 0, num(r[C.fat]) ?? 0, num(r[C.fiber]) ?? 0,
    english.names.get(code) || null,
  ]);
}
foods.sort((a, b) => a[0] - b[0]);

const out = join(dirname(fileURLToPath(import.meta.url)), '../src/infrastructure/data/ciqual.json');
writeFileSync(out, JSON.stringify({
  source: `Anses. ${version}. Table de composition nutritionnelle des aliments Ciqual. https://ciqual.anses.fr`,
  licence: 'Licence Ouverte / Etalab 2.0',
  version,
  columns: ['code', 'name', 'group', 'kcal', 'protein', 'carbs', 'fat', 'fiber', 'nameEn'],
  groups,
  groupsEn,
  foods,
}) + '\n');
console.log(`${foods.length} foods written to ${out}`);
