export const formatRest = (seconds: number) => {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${String(s).padStart(2, '0')}` : `${m} min`;
};

export const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const today = () => new Date().toISOString().slice(0, 10);

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Durée lisible : « 52 min », « 1 h 05 ». */
export const formatDuration = (seconds: number) => {
  const m = Math.max(1, Math.round(seconds / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};

const DURATION_LINES = [
  (d: string) => `Séance bouclée en ${d}`,
  (d: string) => `${d} de sueur, zéro regret`,
  (d: string) => `Pliée en ${d} chrono`,
  (d: string) => `Mission accomplie en ${d}`,
  (d: string) => `${d} d'effort, et pas une seconde de trop`,
  (d: string) => `${d} rien que pour toi`,
  (d: string) => `Affaire réglée en ${d}`,
  (d: string) => `${d} au compteur, et quel compteur`,
];

/** Titre de fin de séance basé sur le chrono global ; `seed` garde la même phrase pour une même séance. */
export function durationHeadline(seconds: number | null | undefined, seed: string): string | null {
  if (!seconds) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + (seed.codePointAt(i) ?? 0)) >>> 0;
  return DURATION_LINES[h % DURATION_LINES.length](formatDuration(seconds));
}
