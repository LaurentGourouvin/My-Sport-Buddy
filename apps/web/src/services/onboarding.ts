import type { NutritionGoal } from './types';

/** Objectif d'entraînement (catalogue) → objectif nutrition proposé par défaut. */
export function nutritionGoalFor(goal: string): NutritionGoal {
  if (goal === 'perte de poids') return 'cut';
  if (goal === 'prise de muscle' || goal === 'force') return 'bulk';
  return 'maintain';
}

/** Jours conseillés (0 = lundi) pour n séances par semaine : espacés, avec des jours de repos entre deux. */
const SPREAD: Record<number, number[]> = {
  1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6],
};
export const suggestDays = (sessionsPerWeek: number) => SPREAD[Math.min(7, Math.max(1, Math.round(sessionsPerWeek)))];
