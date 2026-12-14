export type PhaseGoal = 'reprise' | 'hypertrophie' | 'endurance';

export interface ProgramExercise {
  exerciseId: string;
  sets: number;
  /** ex. "8-12" ou "20 min" */
  reps: string;
  restSeconds: number;
  /** Repetitions In Reserve : reps qu'il resterait en fin de série. */
  rir?: number;
  note?: string;
  /** Superset : enchaîné sans repos avec l'exercice suivant (doubleset, triset). */
  supersetNext?: boolean;
}

/** Enchaîné sans repos avec l'exercice suivant (superset). */
export const linkedToNext = (exercise: ProgramExercise): ProgramExercise => ({ ...exercise, supersetNext: true });

export interface Workout {
  id: string;
  name: string;
  exercises: ProgramExercise[];
}

/** Exercices remplacés le temps d'une séance : position dans la séance → id de l'exercice fait à la place. */
export type ExerciseSwaps = Record<number, string>;

/** "0:band-row,3:push-up" → { 0: 'band-row', 3: 'push-up' } (entrées mal formées ignorées). */
export function parseSwaps(value: string | undefined): ExerciseSwaps {
  const swaps: ExerciseSwaps = {};
  for (const entry of value?.split(',') ?? []) {
    const [position, exerciseId] = entry.split(':');
    if (/^\d+$/.test(position) && exerciseId) swaps[Number(position)] = exerciseId;
  }
  return swaps;
}

/** La séance telle qu'elle est faite : chaque exercice remplacé par celui choisi, s'il existe. */
export function applySwaps(workout: Workout, swaps: ExerciseSwaps, exists: (id: string) => boolean): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((pe, i) => (swaps[i] && exists(swaps[i]) ? { ...pe, exerciseId: swaps[i] } : pe)),
  };
}

export interface Phase {
  id: string;
  /** Plan intégré auquel la phase appartient (`base` en salle, `base-elastiques` aux élastiques). */
  planId: string;
  name: string;
  goal: PhaseGoal;
  startMonth: number;
  endMonth: number;
  sessionsPerWeek: number;
  summary: string;
  progression: string;
  workouts: Workout[];
}

/** Phases d'un plan intégré, dans l'ordre. */
export const planPhases = (phases: Phase[], planId: string): Phase[] => phases.filter((p) => p.planId === planId);

/** Phase courante d'un plan (ses phases seulement) à partir de la date de début du programme (mois 1 = premier mois). */
export function currentPhase(phases: Phase[], startDate: Date, today = new Date()): Phase {
  const months =
    (today.getFullYear() - startDate.getFullYear()) * 12 + (today.getMonth() - startDate.getMonth()) + 1;
  const month = Math.min(Math.max(months, 1), 12);
  return phases.find((p) => month >= p.startMonth && month <= p.endMonth) ?? phases[phases.length - 1];
}

export type TemplateGoal = 'prise de muscle' | 'force' | 'perte de poids' | 'remise en forme' | 'crossfit' | 'course' | 'vélo' | 'souplesse' | 'abdos';
export type TemplateLevel = 'débutant' | 'intermédiaire';
export type TemplateLocation = 'salle' | 'maison' | 'extérieur';

/** Programme « prêt à l'emploi » du catalogue, copiable en programme perso. */
export interface ProgramTemplate {
  id: string;
  name: string;
  goal: TemplateGoal;
  level: TemplateLevel;
  location: TemplateLocation;
  sessionsPerWeek: number;
  durationWeeks: number;
  summary: string;
  tips: string[];
  workouts: Workout[];
}
