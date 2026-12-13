import { i18n } from '../i18n';
import { stableHash } from './hash';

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

const DURATION_LINES = 8; // recap.headline.0 … 7 dans les traductions

/** Titre de fin de séance basé sur le chrono global ; `seed` garde la même phrase pour une même séance. */
export function durationHeadline(seconds: number | null | undefined, seed: string): string | null {
  if (!seconds) return null;
  return i18n.global.t(`recap.headline.${stableHash(seed) % DURATION_LINES}`, { d: formatDuration(seconds) });
}
