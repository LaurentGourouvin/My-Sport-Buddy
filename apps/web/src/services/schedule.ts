import type { Workout, WorkoutLog } from './types';

export const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const WEEKDAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** 0 = lundi … 6 = dimanche. */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d: Date) => addDays(d, -weekday(d));

/** D'où vient la séance prévue : rotation automatique, jour fixe de la semaine type, ou changement ponctuel. */
export type PlanSource = 'auto' | 'week' | 'day';

export interface PlannedDay {
  date: string;
  isToday: boolean;
  isPast: boolean;
  trainingDay: boolean;
  /** Séances réellement faites ce jour-là. */
  done: WorkoutLog[];
  /** Séance prévue (jours à venir, ou aujourd'hui si pas encore faite). */
  planned: Workout | null;
  source: PlanSource | null;
  /** Repos forcé sur un jour d'entraînement. */
  restOverride: boolean;
}

/**
 * Planning du programme actif :
 * 1. un changement ponctuel (dayPlan) l'emporte : une séance précise, ou « rest » ;
 * 2. sinon, sur un jour d'entraînement, la séance fixée pour ce jour de la semaine (weekPlan) ;
 * 3. sinon, les séances tournent dans l'ordre, en reprenant après la dernière faite.
 * Rien n'est bloqué : n'importe quelle séance peut être faite n'importe quel jour.
 */
export function buildPlan(params: {
  from: Date;
  days: number;
  today?: Date;
  trainingDays: number[];
  programId: string | null;
  workouts: Workout[];
  logs: WorkoutLog[];
  weekPlan?: Record<string, string>;
  dayPlan?: Record<string, string>;
}): PlannedDay[] {
  const today = isoDate(params.today ?? new Date());
  const { workouts, programId } = params;
  const keyOf = (w: Workout) => `${programId}/${w.id}`;
  const byKey = new Map(workouts.map((w) => [keyOf(w), w]));
  const logsByDate = new Map<string, WorkoutLog[]>();
  for (const l of params.logs) logsByDate.set(l.date, [...(logsByDate.get(l.date) ?? []), l]);

  // Prochaine séance = celle qui suit la dernière faite dans ce programme (logs triés du plus récent au plus ancien).
  const last = params.logs.find((l) => byKey.has(l.workoutId));
  let next = last ? workouts.findIndex((w) => keyOf(w) === last.workoutId) + 1 : 0;

  const result: PlannedDay[] = [];
  for (let i = 0; i < params.days; i++) {
    const d = addDays(params.from, i);
    const date = isoDate(d);
    const done = logsByDate.get(date) ?? [];
    const trainingDay = params.trainingDays.includes(weekday(d));
    const isPast = date < today;
    const day: PlannedDay = { date, isToday: date === today, isPast, trainingDay, done, planned: null, source: null, restOverride: false };
    result.push(day);
    if (isPast || !workouts.length || done.some((l) => byKey.has(l.workoutId))) continue;

    const override = params.dayPlan?.[date];
    if (override === 'rest') {
      day.restOverride = trainingDay;
      continue;
    }
    if (override && byKey.has(override)) {
      day.planned = byKey.get(override)!;
      day.source = 'day';
      continue;
    }
    if (!trainingDay) continue;
    const fixed = params.weekPlan?.[String(weekday(d))];
    if (fixed && byKey.has(fixed)) {
      day.planned = byKey.get(fixed)!;
      day.source = 'week';
      continue;
    }
    day.planned = workouts[next % workouts.length];
    day.source = 'auto';
    next++;
  }
  return result;
}

/** Lettre d'une séance dans son programme : A, B, C… */
export const sessionLetter = (index: number) => String.fromCharCode(65 + index);
