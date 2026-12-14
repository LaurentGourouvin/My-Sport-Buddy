import { ProgramExercise, Workout } from './program';

/** Un superset compte 2 (doubleset) ou 3 exercices (triset) au plus. */
export const MAX_SUPERSET_SIZE = 3;

/**
 * Découpe une séance en blocs de positions : un exercice marqué `supersetNext` est enchaîné avec le suivant.
 * Une chaîne plus longue que MAX_SUPERSET_SIZE est coupée.
 */
export function exerciseBlocks(exercises: Pick<ProgramExercise, 'supersetNext'>[]): number[][] {
  const blocks: number[][] = [];
  exercises.forEach((exercise, i) => {
    const current = blocks.at(-1);
    const chained = i > 0 && exercises[i - 1].supersetNext && current && current.length < MAX_SUPERSET_SIZE;
    if (chained) current.push(i);
    else blocks.push([i]);
  });
  return blocks;
}

/** Séance enregistrée telle qu'elle sera jouée : pas de lien après le dernier exercice d'un bloc. */
export function normalizeSupersets(workout: Workout): Workout {
  const linked = new Set(exerciseBlocks(workout.exercises).flatMap((block) => block.slice(0, -1)));
  return {
    ...workout,
    exercises: workout.exercises.map((exercise, i) => {
      const copy = { ...exercise };
      if (linked.has(i)) copy.supersetNext = true;
      else delete copy.supersetNext;
      return copy;
    }),
  };
}
