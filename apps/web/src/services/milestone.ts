import { addDays, isoDate } from './schedule';

export interface ProgramMilestone {
  kind: 'program' | 'phase' | 'plan';
  /** Dernier jour inclus (YYYY-MM-DD). */
  endDate: string;
  daysLeft: number;
  /** 1-based. */
  week: number;
  totalWeeks: number;
  /** Nom de la phase suivante pour le plan 12 mois. */
  nextName?: string;
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${a}T12:00:00`) - Date.parse(`${b}T12:00:00`)) / 86400000);

/** Programme perso : fin = début + N semaines. */
export function customMilestone(startedOn: string | null | undefined, durationWeeks: number | null | undefined, today = new Date()): ProgramMilestone | null {
  if (!startedOn || !durationWeeks) return null;
  const start = new Date(`${startedOn}T12:00:00`);
  const endDate = isoDate(addDays(start, durationWeeks * 7 - 1));
  const t = isoDate(today);
  return {
    kind: 'program', endDate, daysLeft: dayDiff(endDate, t),
    week: Math.min(durationWeeks, Math.max(1, Math.floor(dayDiff(t, startedOn) / 7) + 1)), totalWeeks: durationWeeks,
  };
}

/** Date de départ effective d'un plan 12 mois : décalée si on a changé de phase, sinon la date de début du profil. */
export const planStartOf = (profile: { programStartDate: string; planStartDates?: Record<string, string> }, planId: string) =>
  profile.planStartDates?.[planId] ?? profile.programStartDate;

/** Plan 12 mois : fin de la phase en cours (mois startMonth..endMonth à partir de programStartDate). */
export function phaseMilestone(
  programStartDate: string,
  phase: { startMonth: number; endMonth: number },
  next: { name: string } | undefined,
  today = new Date(),
): ProgramMilestone {
  const start = new Date(`${programStartDate}T12:00:00`);
  const phaseStart = new Date(start.getFullYear(), start.getMonth() + phase.startMonth - 1, start.getDate());
  const phaseEnd = addDays(new Date(start.getFullYear(), start.getMonth() + phase.endMonth, start.getDate()), -1);
  const endDate = isoDate(phaseEnd);
  const t = isoDate(today);
  const totalWeeks = Math.max(1, Math.round(dayDiff(endDate, isoDate(phaseStart)) / 7));
  return {
    kind: next ? 'phase' : 'plan', endDate, daysLeft: dayDiff(endDate, t),
    week: Math.min(totalWeeks, Math.max(1, Math.floor(dayDiff(t, isoDate(phaseStart)) / 7) + 1)), totalWeeks,
    nextName: next?.name,
  };
}

/** On prévient 10 jours avant la fin, et on continue tant que rien n'a été décidé. */
export const shouldRemind = (m: ProgramMilestone | null) => !!m && m.daysLeft <= 10;
