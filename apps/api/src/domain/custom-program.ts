import { Workout } from './program';

/** Programme créé par l'utilisateur. Les séances réutilisent le format des programmes intégrés. */
export interface CustomProgram {
  id?: string;
  userEmail: string;
  name: string;
  description: string;
  workouts: Workout[];
  /** Durée prévue en semaines (null = sans fin). Sert au rappel « fin de programme ». */
  durationWeeks?: number | null;
  /** Date (YYYY-MM-DD) à laquelle le programme a été activé la première fois. */
  startedOn?: string | null;
}

export interface CustomProgramRepository {
  findByUser(userEmail: string): Promise<CustomProgram[]>;
  findOne(userEmail: string, id: string): Promise<CustomProgram | null>;
  save(program: CustomProgram): Promise<CustomProgram>;
  delete(userEmail: string, id: string): Promise<void>;
  deleteByName(userEmail: string, name: string): Promise<void>;
}
export const CUSTOM_PROGRAM_REPOSITORY = Symbol('CUSTOM_PROGRAM_REPOSITORY');

/** Retourne les ids d'exercices inconnus (vide si le programme est valide). */
export function unknownExerciseIds(program: Pick<CustomProgram, 'workouts'>, knownIds: Set<string>): string[] {
  return [
    ...new Set(program.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId)).filter((id) => !knownIds.has(id))),
  ];
}

/** Date de fin (YYYY-MM-DD, dernier jour inclus) d'un programme démarré, ou null s'il n'a pas de durée. */
export function programEndDate(program: Pick<CustomProgram, 'durationWeeks' | 'startedOn'>): string | null {
  if (!program.startedOn || !program.durationWeeks) return null;
  const d = new Date(`${program.startedOn}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + program.durationWeeks * 7 - 1);
  return d.toISOString().slice(0, 10);
}
