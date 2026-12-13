import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  WEIGHT_REPOSITORY, WeightEntry, WeightRepository, weeklyAverages,
  WORKOUT_LOG_REPOSITORY, WorkoutLog, WorkoutLogRepository, WorkoutSummary, summarizeWorkout,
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

  /** Enregistre la séance et renvoie le résumé (tonnage, équivalences, records) pour l'écran de célébration. */
  async logWorkout(email: string, log: Omit<WorkoutLog, 'userEmail' | 'id'>): Promise<{ log: WorkoutLog; summary: WorkoutSummary }> {
    const history = await this.workouts.findByUser(email);
    const saved = await this.workouts.save({ ...log, userEmail: email });
    return { log: saved, summary: summarizeWorkout(log.sets, history) };
  }

  async updateFeedback(email: string, id: string, feedback: Pick<WorkoutLog, 'rating' | 'nextTime' | 'comment'>): Promise<WorkoutLog> {
    const log = await this.workouts.findOne(email, id);
    if (!log) throw new NotFoundException('Séance introuvable');
    return this.workouts.save({ ...log, ...feedback });
  }

}
