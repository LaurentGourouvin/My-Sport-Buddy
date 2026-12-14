import { formatDate, i18n } from '../i18n';
import type { Workout, WorkoutLog } from './types';

/** Indices des jours de la semaine : 0 = lundi … 6 = dimanche. */
export const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** 0 = lundi … 6 = dimanche. */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const startOfWeek = (d: Date) => addDays(d, -weekday(d));

const A_MONDAY = new Date(2024, 0, 1);
/** Nom du jour dans la langue courante (« lun. » / « lundi », « Mon » / « Monday »…). */
export const weekdayName = (day: number, style: 'short' | 'long' = 'long') => formatDate(addDays(A_MONDAY, day), { weekday: style });

/** « aujourd'hui », « demain » ou le nom du jour, pour une date YYYY-MM-DD à venir. */
export function relativeDay(date: string, today = new Date()): string {
  const diff = Math.round((new Date(`${date}T12:00:00`).getTime() - new Date(today).setHours(12, 0, 0, 0)) / 86400000);
  if (diff === 0) return i18n.global.t('common.todayLower');
  if (diff === 1) return i18n.global.t('common.tomorrow');
  return weekdayName(weekday(new Date(`${date}T12:00:00`)));
}

/** D'où vient la séance prévue : rotation automatique, semaine type, ou changement ponctuel. */
export type PlanSource = 'auto' | 'week' | 'day';

/** Repos forcé sur un jour précis (dayPlan). */
export const REST = 'rest';
/** Programmes suivis en même temps (et donc entrées au plus par jour). */
export const MAX_FOLLOWED = 3;
/** Programme d'une entrée de planning : `programId` (rotation) ou `programId/workoutId` (séance fixe). */
export const programOf = (entry: string) => entry.split('/')[0];

export interface PlannedSession {
  programId: string;
  workout: Workout;
  /** Lettre de la séance dans son programme (A, B…). */
  letter: string;
  source: PlanSource;
}

export interface PlannedDay {
  date: string;
  isToday: boolean;
  isPast: boolean;
  trainingDay: boolean;
  /** Séances réellement faites ce jour-là. */
  done: WorkoutLog[];
  /** Séances prévues (jours à venir, ou aujourd'hui pour les programmes pas encore faits), dans l'ordre des programmes. */
  planned: PlannedSession[];
  /** Repos forcé sur un jour d'entraînement. */
  restOverride: boolean;
}

export interface ScheduledProgram { programId: string; workouts: Workout[] }

export interface ScheduleParams {
  trainingDays: number[];
  /** Programmes suivis, le principal en premier. */
  programs: ScheduledProgram[];
  /** Jour ("0" = lundi) → programmes ou séances ; absent = le programme principal, dans l'ordre. */
  weekPlan?: Record<string, string[]>;
  /** Date → programmes ou séances, ou ["rest"]. */
  dayPlan?: Record<string, string[]>;
}

/** Entrées de la semaine type pour un jour d'entraînement (le programme principal par défaut). */
export function weekEntries(params: Pick<ScheduleParams, 'programs' | 'weekPlan'>, day: number): string[] {
  const fixed = params.weekPlan?.[String(day)];
  if (fixed?.length) return fixed;
  return params.programs.slice(0, 1).map((p) => p.programId);
}

/** Entrées prévues un jour donné, hors changement ponctuel : la semaine type les jours d'entraînement, rien sinon. */
export const usualEntries = (params: ScheduleParams, d: Date): string[] =>
  params.trainingDays.includes(weekday(d)) ? weekEntries(params, weekday(d)) : [];

/** Jours de la semaine où un programme a une séance (rotation ou séance fixe). */
export const daysOfProgram = (params: ScheduleParams, programId: string) =>
  params.trainingDays.filter((d) => weekEntries(params, d).some((e) => programOf(e) === programId));

/**
 * Planning des programmes suivis :
 * 1. un changement ponctuel (dayPlan) l'emporte : des programmes ou séances précises, ou « rest » ;
 * 2. sinon, sur un jour d'entraînement, la semaine type (weekPlan), par défaut le programme principal ;
 * 3. un programme sans séance fixe fait tourner ses séances dans l'ordre, en reprenant après la dernière faite.
 * Chaque programme a sa propre rotation. Rien n'est bloqué : n'importe quelle séance peut être faite n'importe quel jour.
 */
export function buildPlan(params: ScheduleParams & { from: Date; days: number; today?: Date; logs: WorkoutLog[] }): PlannedDay[] {
  const today = isoDate(params.today ?? new Date());
  const programs = new Map(params.programs.map((p) => [p.programId, p]));
  const logsByDate = new Map<string, WorkoutLog[]>();
  for (const l of params.logs) logsByDate.set(l.date, [...(logsByDate.get(l.date) ?? []), l]);

  // Prochaine séance de chaque programme = celle qui suit la dernière faite (logs triés du plus récent au plus ancien).
  const next = new Map(
    params.programs.map((p) => {
      const last = params.logs.find((l) => programOf(l.workoutId) === p.programId);
      const index = last ? p.workouts.findIndex((w) => `${p.programId}/${w.id}` === last.workoutId) + 1 : 0;
      return [p.programId, index] as const;
    }),
  );

  const result: PlannedDay[] = [];
  for (let i = 0; i < params.days; i++) {
    const d = addDays(params.from, i);
    const date = isoDate(d);
    const done = logsByDate.get(date) ?? [];
    const trainingDay = params.trainingDays.includes(weekday(d));
    const isPast = date < today;
    const day: PlannedDay = { date, isToday: date === today, isPast, trainingDay, done, planned: [], restOverride: false };
    result.push(day);
    if (isPast) continue;

    const override = params.dayPlan?.[date];
    if (override?.includes(REST)) {
      day.restOverride = trainingDay;
      continue;
    }
    const entries = override?.length ? override : usualEntries(params, d);
    for (const entry of entries) {
      const [programId, workoutId] = entry.split('/');
      const program = programs.get(programId);
      if (!program?.workouts.length || done.some((l) => programOf(l.workoutId) === programId)) continue;
      let index = program.workouts.findIndex((w) => w.id === workoutId);
      if (!workoutId) {
        index = next.get(programId)! % program.workouts.length;
        next.set(programId, index + 1);
      }
      if (index < 0) continue;
      const source: PlanSource = override?.length ? 'day' : workoutId ? 'week' : 'auto';
      day.planned.push({ programId, workout: program.workouts[index], letter: sessionLetter(index), source });
    }
  }
  return result;
}

/** Lettre d'une séance dans son programme : A, B, C… */
export const sessionLetter = (index: number) => String.fromCharCode(65 + index);
