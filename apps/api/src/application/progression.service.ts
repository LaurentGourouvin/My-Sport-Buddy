import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Workout } from '../domain/program';
import { WORKOUT_LOG_REPOSITORY, WorkoutLogRepository } from '../domain/progress';
import { DEFAULT_INCREMENTS, ExerciseTarget, workoutTargets } from '../domain/progression';
import { EXERCISES } from '../infrastructure/data/exercises.data';
import { contentFor } from '../infrastructure/data/content';
import { CustomProgramService } from './custom-program.service';
import { ProfileService } from './profile.service';

/** Programme intégré (plan 12 mois) : même id que côté web. */
const BASE_PROGRAM_ID = 'base';

@Injectable()
export class ProgressionService {
  private readonly categoryOf = new Map(EXERCISES.map((e) => [e.id, e.category]));

  constructor(
    @Inject(WORKOUT_LOG_REPOSITORY) private readonly workouts: WorkoutLogRepository,
    private readonly profiles: ProfileService,
    private readonly customPrograms: CustomProgramService,
  ) {}

  /** Objectifs série par série de la prochaine séance `programId/workoutId`, alignés sur ses exercices. */
  async targets(email: string, key: string): Promise<(ExerciseTarget | null)[]> {
    const [workout, logs, profile] = await Promise.all([this.findWorkout(email, key), this.workouts.findByUser(email), this.profiles.get(email)]);
    return workoutTargets(workout, logs, (pe) => {
      const category = this.categoryOf.get(pe.exerciseId);
      return profile.loadIncrements[pe.exerciseId] ?? (category ? DEFAULT_INCREMENTS[category] : 0);
    });
  }

  private async findWorkout(email: string, key: string): Promise<Workout> {
    const [programId, workoutId] = key.split('/');
    const workouts = programId === BASE_PROGRAM_ID
      ? contentFor('fr').phases.flatMap((p) => p.workouts)
      : (await this.customPrograms.get(email, programId)).workouts;
    const workout = workouts.find((w) => w.id === workoutId);
    if (!workout) throw new NotFoundException('Séance introuvable');
    return workout;
  }
}
