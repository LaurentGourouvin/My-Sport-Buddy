/**
 * Lit une durée dans le champ « reps » d'un exercice : « 30 s », « 45 s », « 1 min », « 20-25 min », « 1 h 30 ».
 * Retourne des secondes (première valeur d'une fourchette) ou null si ce n'est pas une durée.
 */
export function durationSeconds(reps: string): number | null {
  const r = reps.toLowerCase().trim();
  const h = r.match(/^(\d+)\s*h\s*(\d+)?/);
  if (h) return Number(h[1]) * 3600 + Number(h[2] ?? 0) * 60;
  const m = r.match(/^(\d+)(?:\s*-\s*\d+)?\s*min/);
  if (m) return Number(m[1]) * 60;
  const s = r.match(/^(\d+)(?:\s*-\s*\d+)?\s*s\b/);
  if (s) return Number(s[1]);
  return null;
}
