/**
 * Lit une durée dans le champ « reps » d'un exercice : « 30 s », « 45 s », « 1 min », « 20-25 min », « 1 h 30 ».
 * Retourne des secondes (première valeur d'une fourchette) ou null si ce n'est pas une durée.
 */
export function durationSeconds(reps: string): number | null {
  const r = reps.toLowerCase().trim();
  // « 3 × 10 min » : blocs répétés.
  const blocks = /^(\d+)\s*[×x]\s*(\d+)\s*min/.exec(r);
  if (blocks) return Number(blocks[1]) * Number(blocks[2]) * 60;
  const h = /^(\d+)\s*h\s*(\d+)?/.exec(r);
  if (h) return Number(h[1]) * 3600 + Number(h[2] ?? 0) * 60;
  const m = /^(\d+)(?:\s*-\s*\d+)?\s*min/.exec(r);
  if (m) return Number(m[1]) * 60;
  const s = /^(\d+)(?:\s*-\s*\d+)?\s*s\b/.exec(r);
  if (s) return Number(s[1]);
  return null;
}
