import { formatNumber } from '../i18n';
import type { SetLog } from './types';

type LoggedSet = Pick<SetLog, 'reps' | 'weightKg'>;
type Range = readonly [min: number, max: number];

/** Résumé compact des séries d'un exercice : nombre de séries, fourchette de reps et de charge (null au poids du corps). */
export interface SetsSummary { count: number; reps: Range; load: Range | null }

const rangeOf = (values: number[]): Range => [Math.min(...values), Math.max(...values)];

export function summarizeSets(sets: LoggedSet[]): SetsSummary {
  const loads = sets.map((s) => s.weightKg).filter((kg) => kg > 0);
  return { count: sets.length, reps: rangeOf(sets.map((s) => s.reps)), load: loads.length ? rangeOf(loads) : null };
}

/** « 9 » ou « 7–9 » ; les nombres suivent la langue (virgule en français). */
export const formatRange = ([min, max]: Range, digits = 2) =>
  min === max ? formatNumber(min, digits) : `${formatNumber(min, digits)}–${formatNumber(max, digits)}`;
