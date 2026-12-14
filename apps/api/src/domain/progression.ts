import { ExerciseCategory } from './exercise';
import { ProgramExercise, Workout } from './program';
import { NextTime, SetLog, WorkoutLog } from './progress';

/**
 * Surcharge progressive guidée, par double progression :
 * on monte les reps dans la fourchette, puis la charge quand toutes les séries touchent le haut.
 */

/** Ce que l'appli propose pour la prochaine séance d'un exercice. */
export type ProgressionAction = 'start' | 'increase' | 'reps' | 'hold' | 'deload';

/** Pourquoi : sert au libellé affiché (clé `progression.reason.<id>` côté web). */
export type ProgressionReason =
  | 'firstTime' | 'firstTimeBodyweight' | 'allTop' | 'belowTop' | 'hard' | 'askedHold' | 'askedLighter' | 'askedHeavier' | 'askedReps' | 'beyondRange';

export interface SetTarget {
  /** null : pas de charge connue (première fois). 0 : poids du corps. */
  weightKg: number | null;
  reps: number;
}

export interface ExerciseTarget {
  exerciseId: string;
  action: ProgressionAction;
  reason: ProgressionReason;
  repRange: [number, number];
  /** Palier de charge utilisé (kg) ; 0 = pas de charge à ajouter. */
  incrementKg: number;
  /** Poids du corps sans lest : on progresse en reps seulement, pas de charge à saisir. */
  bodyweight: boolean;
  /** Élastique : la résistance (kg indiqués sur l'élastique) se saisit, on progresse en changeant d'élastique. */
  band: boolean;
  /** Date de la séance de référence (la dernière qui contient l'exercice). */
  basedOn: string | null;
  sets: SetTarget[];
}

export interface ProgressionInput {
  exerciseId: string;
  repRange: [number, number];
  setCount: number;
  incrementKg: number;
  /** Exercice au poids du corps sans lest (voir loadFor). */
  bodyweight?: boolean;
  /** Exercice à l'élastique (voir loadFor). */
  band?: boolean;
  /** Dernière séance contenant l'exercice (ressenti compris), null si jamais fait. */
  last: Pick<WorkoutLog, 'date' | 'sets' | 'rating' | 'nextTime'> | null;
}

/** Palier par défaut selon le matériel : 2,5 kg en poids libre et poulie, un cran (~5 kg) sur machine. */
export const DEFAULT_INCREMENTS: Record<ExerciseCategory, number> = {
  'poids libre': 2.5, poulie: 2.5, machine: 5, 'poids du corps': 0, élastique: 0, cardio: 0,
};

/** Paliers proposés à l'utilisateur pour régler un exercice. */
export const INCREMENT_CHOICES = [0, 1, 1.25, 2, 2.5, 5, 7.5, 10] as const;

/** Rabais d'une décharge (−10 %). */
const DELOAD_FACTOR = 0.9;
/** Ressenti à partir duquel on ne monte pas (1 = très dur, 2 = dur). */
const HARD_RATING = 2;

/** "8-12" → [8, 12], "10" → [10, 10] ; null pour une durée ("30 s") ou un texte libre. */
export function parseRepRange(reps: string): [number, number] | null {
  const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(reps.trim());
  if (!m) return null;
  const low = Number(m[1]);
  const high = Number(m[2] ?? m[1]);
  return low > 0 && high >= low ? [low, high] : null;
}

const roundHalf = (kg: number) => Math.round(kg * 2) / 2;
/** Arrondi au palier inférieur (au moins 0). */
const floorTo = (kg: number, step: number) => (step > 0 ? Math.max(0, Math.floor(kg / step + 1e-9) * step) : kg);
const clamp = (n: number, [low, high]: [number, number]) => Math.min(high, Math.max(low, n));

/** Séries de travail dans l'ordre, une par setIndex (la dernière saisie gagne). */
function workSets(sets: SetLog[]): SetLog[] {
  const byIndex = new Map<number, SetLog>();
  for (const s of sets) if (s.reps > 0) byIndex.set(s.setIndex, s);
  return [...byIndex.values()].sort((a, b) => a.setIndex - b.setIndex);
}

/** Étend la liste à `count` séries : les séries en plus reprennent la dernière connue. */
function spread<T>(items: T[], count: number): T[] {
  return Array.from({ length: count }, (_, i) => items[Math.min(i, items.length - 1)]);
}

function decide(input: ProgressionInput, done: SetLog[]): { action: ProgressionAction; reason: ProgressionReason } {
  const { last, repRange, incrementKg } = input;
  const nextTime: NextTime | null | undefined = last?.nextTime;
  if (!last || !done.length) return { action: 'start', reason: input.bodyweight ? 'firstTimeBodyweight' : 'firstTime' };
  // Le choix explicite de l'utilisateur passe avant la règle.
  if (nextTime === 'alléger') return { action: 'deload', reason: 'askedLighter' };
  if (nextTime === 'garder pareil') return { action: 'hold', reason: 'askedHold' };
  if ((last.rating ?? 5) <= HARD_RATING) return { action: 'hold', reason: 'hard' };
  if (nextTime === 'plus de reps') return { action: 'reps', reason: 'askedReps' };
  // Un élastique se « charge » en passant au suivant, dès qu'une résistance a été notée.
  const loadable = (incrementKg > 0 || !!input.band) && done.some((s) => s.weightKg > 0);
  if (nextTime === 'augmenter la charge' && loadable) return { action: 'increase', reason: 'askedHeavier' };
  const allTop = done.length >= input.setCount && done.every((s) => s.reps >= repRange[1]);
  if (allTop) return loadable ? { action: 'increase', reason: 'allTop' } : { action: 'reps', reason: 'beyondRange' };
  return { action: 'reps', reason: 'belowTop' };
}

/** Objectif série par série pour la prochaine séance d'un exercice. */
export function nextTarget(input: ProgressionInput): ExerciseTarget {
  const { exerciseId, repRange, setCount, incrementKg, last } = input;
  const bodyweight = input.bodyweight ?? false;
  const band = input.band ?? false;
  const done = workSets(last?.sets ?? []);
  const { action, reason } = decide(input, done);
  const base = { exerciseId, action, reason, repRange, incrementKg, bodyweight, band, basedOn: last?.date ?? null };
  if (action === 'start') return { ...base, sets: spread([{ weightKg: bodyweight ? 0 : null, reps: repRange[0] }], setCount) };

  const previous = spread(done, setCount);
  const top = Math.max(...done.map((s) => s.weightKg));
  const sets = previous.map((s): SetTarget => {
    // Élastique : on propose la résistance de la dernière fois, l'élastique plus dur ou plus léger se choisit en séance.
    if (band && (action === 'increase' || action === 'deload')) return { weightKg: s.weightKg, reps: repRange[0] };
    switch (action) {
      case 'increase':
        return { weightKg: roundHalf(top + incrementKg), reps: repRange[0] };
      case 'deload':
        return { weightKg: roundHalf(floorTo(s.weightKg * DELOAD_FACTOR, incrementKg)), reps: repRange[0] };
      case 'hold':
        return { weightKg: s.weightKg, reps: clamp(s.reps, repRange) };
      default: // reps : +1 rep par série ; au poids du corps, on peut dépasser le haut de la fourchette.
        return { weightKg: s.weightKg, reps: reason === 'beyondRange' ? s.reps + 1 : clamp(s.reps + 1, repRange) };
    }
  });
  return { ...base, sets };
}

/** Dernière séance (logs du plus récent au plus ancien) qui contient l'exercice, réduite à ses séries. */
export function lastLogWith(logs: WorkoutLog[], exerciseId: string): ProgressionInput['last'] {
  const log = logs.find((l) => l.sets.some((s) => s.exerciseId === exerciseId && s.reps > 0));
  if (!log) return null;
  return { date: log.date, rating: log.rating, nextTime: log.nextTime, sets: log.sets.filter((s) => s.exerciseId === exerciseId) };
}

/**
 * Objectifs d'une séance, alignés sur ses exercices.
 * null pour un exercice sans fourchette de reps (durée, distance…) ou qui ne se travaille pas en progression (étirement).
 */
export function workoutTargets(
  workout: Workout,
  logs: WorkoutLog[],
  loadOf: (pe: ProgramExercise) => Load,
  progresses: (pe: ProgramExercise) => boolean = () => true,
): (ExerciseTarget | null)[] {
  return workout.exercises.map((pe) => {
    const repRange = parseRepRange(pe.reps);
    if (!repRange || !progresses(pe)) return null;
    return nextTarget({ exerciseId: pe.exerciseId, repRange, setCount: pe.sets, ...loadOf(pe), last: lastLogWith(logs, pe.exerciseId) });
  });
}

export interface Load { incrementKg: number; bodyweight: boolean; band: boolean }

/**
 * Palier d'un exercice : celui choisi par l'utilisateur, sinon celui du matériel.
 * Un exercice au poids du corps reste « sans charge » tant qu'aucun palier n'est choisi.
 * Un élastique n'a pas de palier : sa résistance se note à chaque série.
 */
export function loadFor(category: ExerciseCategory | undefined, custom: number | undefined): Load {
  if (category === 'élastique') return { incrementKg: 0, bodyweight: false, band: true };
  const incrementKg = custom ?? (category ? DEFAULT_INCREMENTS[category] : 0);
  return { incrementKg, bodyweight: category === 'poids du corps' && incrementKg === 0, band: false };
}

const EXERCISE_ID = /^[\w-]{1,60}$/;
const MAX_CUSTOM_INCREMENTS = 300;

/** Garde uniquement des paliers connus pour des ids valides. */
export function sanitizeIncrements(map: Record<string, unknown>): Record<string, number> {
  const allowed = new Set<number>(INCREMENT_CHOICES);
  return Object.fromEntries(
    Object.entries(map)
      .filter(([k, v]) => EXERCISE_ID.test(k) && typeof v === 'number' && allowed.has(v))
      .slice(0, MAX_CUSTOM_INCREMENTS),
  ) as Record<string, number>;
}
