import { isBuiltInPlan } from './schedule';

/**
 * Date de départ propre à un plan intégré (plan id → YYYY-MM-DD), posée quand on change de phase avant la date.
 * Absente = la date de début du programme du profil. Les phases suivantes se décalent d'autant.
 */
export type PlanStartDates = Record<string, string>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Garde seulement les plans intégrés avec une date valide. */
export function sanitizePlanStartDates(raw: unknown): PlanStartDates {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(([planId, date]) => isBuiltInPlan(planId) && typeof date === 'string' && ISO_DATE.test(date) && !Number.isNaN(Date.parse(date))),
  );
}

/** Date de départ effective d'un plan intégré. */
export const planStartDate = (profile: { programStartDate: string; planStartDates: PlanStartDates }, planId: string) =>
  profile.planStartDates[planId] ?? profile.programStartDate;

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Date de départ du plan pour que `today` (YYYY-MM-DD) soit le premier jour de la phase :
 * on recule de (startMonth - 1) mois, le jour étant ramené au dernier jour du mois si besoin (31 → 30, 28…).
 */
export function startDateForPhase(phase: { startMonth: number }, today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const index = y * 12 + (m - 1) - (phase.startMonth - 1);
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(Math.min(d, lastDay))}`;
}

/** Nouvelles dates de départ après un changement de phase ; une date égale à celle du profil n'est pas gardée. */
export function withPlanStart(
  profile: { programStartDate: string; planStartDates: PlanStartDates },
  planId: string,
  date: string,
): PlanStartDates {
  const others = Object.fromEntries(Object.entries(profile.planStartDates).filter(([id]) => id !== planId));
  return date === profile.programStartDate ? others : { ...others, [planId]: date };
}
