import { Workout } from './program';

/** Programme créé par l'utilisateur. Les séances réutilisent le format des programmes intégrés. */
export interface CustomProgram {
  id?: string;
  userEmail: string;
  name: string;
  description: string;
  workouts: Workout[];
}

export interface CustomProgramRepository {
  findByUser(userEmail: string): Promise<CustomProgram[]>;
  findOne(userEmail: string, id: string): Promise<CustomProgram | null>;
  save(program: CustomProgram): Promise<CustomProgram>;
  delete(userEmail: string, id: string): Promise<void>;
}
export const CUSTOM_PROGRAM_REPOSITORY = Symbol('CUSTOM_PROGRAM_REPOSITORY');

/** Retourne les ids d'exercices inconnus (vide si le programme est valide). */
export function unknownExerciseIds(program: Pick<CustomProgram, 'workouts'>, knownIds: Set<string>): string[] {
  return [
    ...new Set(program.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId)).filter((id) => !knownIds.has(id))),
  ];
}
