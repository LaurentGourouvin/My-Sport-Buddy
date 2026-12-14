/**
 * Valeurs notées à l'avance pour une séance prévue (ex. la résistance des élastiques et les reps de mercredi) :
 * séance (`programId/workoutId`) → exercice → valeur par série (null = rien de noté).
 * Une table pour les kg (`plannedLoads`), une pour les reps (`plannedReps`).
 * Reprises au lancement de la séance, effacées quand elle est enregistrée.
 */
export type PlannedLoads = Record<string, Record<string, (number | null)[]>>;

const WORKOUT_KEY = /^[\w-]{1,60}\/[\w-]{1,40}$/;
const EXERCISE_ID = /^[\w-]{1,60}$/;
const MAX_WORKOUTS = 50;
const MAX_EXERCISES = 30;
const MAX_SETS = 20;
const MAX_KG = 1000;
const MAX_REPS = 200;

/** Ce qu'une valeur peut être : kg (décimales permises) ou reps (entier). */
interface Bounds { max: number; integer: boolean }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const valueOrNull = (v: unknown, { max, integer }: Bounds) =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max && (!integer || Number.isInteger(v)) ? v : null;

/** Valeurs d'un exercice : nombres valides ou null, sans null en fin de liste ; null si rien de noté. */
function cleanSets(value: unknown, bounds: Bounds): (number | null)[] | null {
  if (!Array.isArray(value)) return null;
  const sets = value.slice(0, MAX_SETS).map((v) => valueOrNull(v, bounds));
  while (sets.length && sets.at(-1) === null) sets.pop();
  return sets.length ? sets : null;
}

function cleanWorkout(value: unknown, bounds: Bounds): Record<string, (number | null)[]> | null {
  if (!isRecord(value)) return null;
  const entries = Object.entries(value)
    .filter(([id]) => EXERCISE_ID.test(id))
    .map(([id, sets]) => [id, cleanSets(sets, bounds)] as const)
    .filter((e): e is readonly [string, (number | null)[]] => e[1] !== null)
    .slice(0, MAX_EXERCISES);
  return entries.length ? Object.fromEntries(entries) : null;
}

/** Garde uniquement des séances, exercices et valeurs valides (le reste est ignoré). */
function sanitizePlanned(map: unknown, bounds: Bounds): PlannedLoads {
  if (!isRecord(map)) return {};
  const entries = Object.entries(map)
    .filter(([key]) => WORKOUT_KEY.test(key))
    .map(([key, workout]) => [key, cleanWorkout(workout, bounds)] as const)
    .filter((e): e is readonly [string, Record<string, (number | null)[]>] => e[1] !== null)
    .slice(0, MAX_WORKOUTS);
  return Object.fromEntries(entries);
}

/** Charges notées à l'avance (kg, décimales permises). */
export const sanitizePlannedLoads = (map: unknown): PlannedLoads => sanitizePlanned(map, { max: MAX_KG, integer: false });
/** Reps notées à l'avance (entiers). */
export const sanitizePlannedReps = (map: unknown): PlannedLoads => sanitizePlanned(map, { max: MAX_REPS, integer: true });

/** Valeurs prévues sans celles d'une séance (une fois faite). */
export function withoutWorkout(planned: PlannedLoads, workoutKey: string): PlannedLoads {
  return Object.fromEntries(Object.entries(planned).filter(([key]) => key !== workoutKey));
}
