import type { Workout, WorkoutLog } from './types';

export const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const WEEKDAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** 0 = lundi … 6 = dimanche. */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d: Date) => addDays(d, -weekday(d));

export interface PlannedDay {
  date: string;
  isToday: boolean;
  isPast: boolean;
  trainingDay: boolean;
  /** Séances réellement faites ce jour-là. */
  done: WorkoutLog[];
  /** Séance prévue (jours à venir, ou aujourd'hui si pas encore faite). */
  planned: Workout | null;
}

/**
 * Planning : les séances du programme actif tournent dans l'ordre sur les jours d'entraînement choisis,
 * en reprenant après la dernière séance faite.
 */
export function buildPlan(params: {
  from: Date;
  days: number;
  today?: Date;
  trainingDays: number[];
  programId: string | null;
  workouts: Workout[];
  logs: WorkoutLog[];
}): PlannedDay[] {
  const today = isoDate(params.today ?? new Date());
  const { workouts, programId } = params;
  const keys = workouts.map((w) => `${programId}/${w.id}`);
  const logsByDate = new Map<string, WorkoutLog[]>();
  for (const l of params.logs) logsByDate.set(l.date, [...(logsByDate.get(l.date) ?? []), l]);

  // Prochaine séance = celle qui suit la dernière faite dans ce programme (logs triés du plus récent au plus ancien).
  const last = params.logs.find((l) => keys.includes(l.workoutId));
  let next = last ? (keys.indexOf(last.workoutId) + 1) % Math.max(workouts.length, 1) : 0;

  const result: PlannedDay[] = [];
  for (let i = 0; i < params.days; i++) {
    const d = addDays(params.from, i);
    const date = isoDate(d);
    const done = logsByDate.get(date) ?? [];
    const trainingDay = params.trainingDays.includes(weekday(d));
    const isPast = date < today;
    let planned: Workout | null = null;
    if (!isPast && workouts.length && trainingDay && !done.some((l) => keys.includes(l.workoutId))) {
      planned = workouts[next % workouts.length];
      next++;
    }
    result.push({ date, isToday: date === today, isPast, trainingDay, done, planned });
  }
  return result;
}
