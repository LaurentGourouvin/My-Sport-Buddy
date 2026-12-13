import { Inject, Injectable } from '@nestjs/common';
import {
  WEIGHT_REPOSITORY, WeightEntry, WeightRepository, weeklyAverages,
  WORKOUT_LOG_REPOSITORY, WorkoutLog, WorkoutLogRepository,
} from '../domain/progress';

@Injectable()
export class ProgressService {
  constructor(
    @Inject(WEIGHT_REPOSITORY) private readonly weights: WeightRepository,
    @Inject(WORKOUT_LOG_REPOSITORY) private readonly workouts: WorkoutLogRepository,
  ) {}

  async weightHistory(email: string) {
    const entries = await this.weights.findByUser(email);
    return { entries, weekly: weeklyAverages(entries) };
  }

  addWeight(email: string, date: string, weightKg: number): Promise<WeightEntry> {
    return this.weights.save({ userEmail: email, date, weightKg });
  }

  workoutHistory(email: string): Promise<WorkoutLog[]> {
    return this.workouts.findByUser(email);
  }

  logWorkout(email: string, log: Omit<WorkoutLog, 'userEmail' | 'id'>): Promise<WorkoutLog> {
    return this.workouts.save({ ...log, userEmail: email });
  }
}
