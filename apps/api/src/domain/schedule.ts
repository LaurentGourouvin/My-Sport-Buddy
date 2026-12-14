/**
 * Programmes suivis en parallèle et semaine type.
 * Une entrée de planning est soit un programme (`programId` : ses séances tournent dans l'ordre),
 * soit une séance précise (`programId/workoutId`). Un jour précis peut aussi être un repos (`rest`).
 */

/** Plan intégré sur 12 mois (phase en cours), en salle. */
export const BASE_PROGRAM_ID = 'base';
/** Même plan sur 12 mois, aux élastiques (et pompes). */
export const BANDS_PLAN_ID = 'base-elastiques';
/** Plans intégrés : leurs séances viennent des phases, pas d'un programme perso. */
export const BUILT_IN_PLAN_IDS: readonly string[] = [BASE_PROGRAM_ID, BANDS_PLAN_ID];
export const isBuiltInPlan = (id: string) => BUILT_IN_PLAN_IDS.includes(id);
/** Nombre de programmes suivis en même temps, et donc d'entrées au plus par jour. */
export const MAX_FOLLOWED_PROGRAMS = 3;
export const REST = 'rest';

export type WeekPlan = Record<string, string[]>;
export type DayPlan = Record<string, string[]>;

const PROGRAM_ID = /^[\w-]{1,60}$/;
const ENTRY = /^[\w-]{1,60}(\/[\w-]{1,40})?$/;
const WEEKDAY_KEY = /^[0-6]$/;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
/** Changements ponctuels gardés : 30 jours dans le passé. */
const DAY_PLAN_HISTORY_DAYS = 30;

/** Programme d'une entrée de planning. */
export const programOf = (entry: string) => entry.split('/')[0];

/** Ancien format (une seule entrée en texte) ou nouveau (liste). */
const asList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  return typeof value === 'string' ? [value] : [];
};

/** Entrées valides, sans doublon de programme (un programme apparaît une fois par jour), 3 au plus. */
function cleanEntries(value: unknown): string[] {
  const seen = new Set<string>();
  const entries: string[] = [];
  for (const entry of asList(value)) {
    if (typeof entry !== 'string' || !ENTRY.test(entry) || entry === REST || seen.has(programOf(entry))) continue;
    seen.add(programOf(entry));
    entries.push(entry);
  }
  return entries.slice(0, MAX_FOLLOWED_PROGRAMS);
}

/** Programmes suivis : ids valides, sans doublon, 3 au plus. */
export function sanitizeProgramIds(ids: unknown): string[] {
  const valid = asList(ids).filter((id): id is string => typeof id === 'string' && PROGRAM_ID.test(id));
  return [...new Set(valid)].slice(0, MAX_FOLLOWED_PROGRAMS);
}

/** Programmes suivis d'un profil enregistré avant le suivi en parallèle : l'ancien programme actif, sinon le plan 12 mois. */
export const migratedProgramIds = (legacyActiveId: string | null | undefined): string[] => [legacyActiveId || BASE_PROGRAM_ID];

/** Semaine type : jour ("0" = lundi) → entrées. Accepte l'ancien format (une séance par jour). */
export function sanitizeWeekPlan(plan: Record<string, unknown>): WeekPlan {
  return Object.fromEntries(
    Object.entries(plan)
      .filter(([day]) => WEEKDAY_KEY.test(day))
      .map(([day, value]) => [day, cleanEntries(value)] as const)
      .filter(([, entries]) => entries.length),
  );
}

/** Changements ponctuels : date → entrées, ou `["rest"]`. Oublie ceux de plus de 30 jours avant `today`. */
export function sanitizeDayPlan(plan: Record<string, unknown>, today: string): DayPlan {
  const since = new Date(`${today}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - DAY_PLAN_HISTORY_DAYS);
  const min = since.toISOString().slice(0, 10);
  return Object.fromEntries(
    Object.entries(plan)
      .filter(([date]) => DATE_KEY.test(date) && date >= min)
      .map(([date, value]) => [date, asList(value).includes(REST) ? [REST] : cleanEntries(value)] as const)
      .filter(([, entries]) => entries.length)
      .slice(0, 366),
  );
}

export interface Schedule {
  programIds: string[];
  trainingDays: number[];
  weekPlan: WeekPlan;
  dayPlan: DayPlan;
}

/**
 * Remet le planning en cohérence après un changement :
 * la semaine type ne garde que les jours d'entraînement, et les entrées ne visent que des programmes suivis.
 */
export function alignSchedule<T extends Schedule>(schedule: T): T {
  const followed = new Set(schedule.programIds);
  const keep = (entries: string[]) => entries.filter((e) => e === REST || followed.has(programOf(e)));
  const weekPlan = Object.fromEntries(
    Object.entries(schedule.weekPlan)
      .filter(([day]) => schedule.trainingDays.includes(Number(day)))
      .map(([day, entries]) => [day, keep(entries)] as const)
      .filter(([, entries]) => entries.length),
  );
  const dayPlan = Object.fromEntries(
    Object.entries(schedule.dayPlan)
      .map(([date, entries]) => [date, keep(entries)] as const)
      .filter(([, entries]) => entries.length),
  );
  return { ...schedule, weekPlan, dayPlan };
}

/** Jour d'entraînement : un changement ponctuel l'emporte (séances ou repos), sinon les jours choisis. */
export function isPlannedDay(schedule: Pick<Schedule, 'trainingDays' | 'dayPlan'>, date: string, weekday: number): boolean {
  const override = schedule.dayPlan[date];
  if (override?.length) return !override.includes(REST);
  return schedule.trainingDays.includes(weekday);
}
