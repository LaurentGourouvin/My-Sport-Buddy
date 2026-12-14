import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  eligibleIds, ENCOURAGEMENT_REPOSITORY, EncouragementRepository, messageText, personalize, pickEncouragementId, stableHash,
} from '../domain/encouragement';
import {
  WEIGHT_REPOSITORY, WeightEntry, WeightRepository, weeklyAverages,
  WORKOUT_LOG_REPOSITORY, WorkoutLog, WorkoutLogRepository, WorkoutSummary, summarizeWorkout, HistoryPage, historyPage, editSets, SetEdit,
} from '../domain/progress';
import { Locale } from '../domain/locale';
import { computeGamification, Gamification, GamificationInput, LogReward, monthlyWrapped, MonthlyWrapped, rewardFor } from '../domain/gamification';
import { DEFAULT_TIME_ZONE, isValidTimeZone, localClock } from '../domain/reminder';
import { AuthUser, displayFirstName } from '../domain/user';
import { ProfileService } from './profile.service';

export interface WorkoutRecap {
  log: WorkoutLog;
  summary: WorkoutSummary;
  /** Message d'encouragement, déjà accordé selon le profil. */
  encouragement: string | null;
  /** XP gagnée, badges débloqués et niveau, pour l'écran de fin de séance. */
  reward: LogReward | null;
}

@Injectable()
export class ProgressService {
  constructor(
    @Inject(WEIGHT_REPOSITORY) private readonly weights: WeightRepository,
    @Inject(WORKOUT_LOG_REPOSITORY) private readonly workouts: WorkoutLogRepository,
    @Inject(ENCOURAGEMENT_REPOSITORY) private readonly encouragements: EncouragementRepository,
    private readonly profiles: ProfileService,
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

  /** Historique d'un mois, groupé par semaine et paginé (évite de renvoyer toute l'année). */
  async historyPage(email: string, month?: string, page?: number): Promise<HistoryPage> {
    return historyPage(await this.workouts.findByUser(email), { month, page });
  }

  /** Enregistre la séance et renvoie le récap (tonnage, équivalences, records, message) pour l'écran de célébration. */
  async logWorkout(user: AuthUser, locale: Locale, log: Omit<WorkoutLog, 'userEmail' | 'id' | 'encouragementId'>): Promise<WorkoutRecap> {
    const { email } = user;
    const history = await this.workouts.findByUser(email);
    // On évite de ressortir un des 60 derniers messages.
    const recent = history.slice(0, 60).map((l) => l.encouragementId).filter((id): id is number => typeof id === 'number');
    const summary = summarizeWorkout(log.sets, history);
    const encouragementId = pickEncouragementId(eligibleIds(await this.encouragements.catalog(), summary.volumeKg), recent);
    const saved = await this.workouts.save({ ...log, userEmail: email, encouragementId });
    await this.profiles.clearPlannedLoads(email, log.workoutId);
    return {
      log: saved, summary,
      encouragement: await this.encouragementText(user, locale, saved, summary.volumeKg),
      reward: await this.rewardFor(email, [saved, ...history], saved),
    };
  }

  /** Récap d'une séance passée : records comparés aux séances d'avant, pas à celles d'après. */
  async recap(user: AuthUser, locale: Locale, id: string): Promise<WorkoutRecap> {
    const { email } = user;
    const history = await this.workouts.findByUser(email); // du plus récent au plus ancien
    const index = history.findIndex((l) => l.id === id);
    if (index === -1) throw new NotFoundException('Séance introuvable');
    const log = history[index];
    const summary = summarizeWorkout(log.sets, history.slice(index + 1));
    return {
      log, summary,
      encouragement: await this.encouragementText(user, locale, log, summary.volumeKg),
      reward: await this.rewardFor(email, history, log),
    };
  }

  private async encouragementText(user: AuthUser, locale: Locale, log: WorkoutLog, volumeKg: number): Promise<string | null> {
    let id = log.encouragementId ?? null;
    if (id === null) {
      // Séances enregistrées avant les messages : un message stable, dérivé de l'id de la séance.
      const ids = eligibleIds(await this.encouragements.catalog(), volumeKg);
      id = ids.length ? ids[stableHash(log.id ?? log.date) % ids.length] : null;
    }
    const message = id === null ? null : await this.encouragements.findOne(id);
    if (!message) return null;
    const profile = await this.profiles.get(user.email);
    const { sex, targetWeightKg } = profile;
    return personalize(messageText(message, locale), { locale, sex, targetWeightKg, firstName: displayFirstName(profile, user) });
  }

  /** Niveau, série, badges et défi du mois. */
  async gamification(email: string): Promise<Gamification> {
    return computeGamification(await this.gamificationInput(email));
  }

  /** Bilan d'un mois (par défaut le mois en cours). */
  async wrapped(email: string, month?: string): Promise<MonthlyWrapped> {
    const input = await this.gamificationInput(email);
    return monthlyWrapped(input, month ?? input.today.slice(0, 7));
  }

  private async rewardFor(email: string, logs: WorkoutLog[], log: WorkoutLog): Promise<LogReward | null> {
    if (!log.id) return null;
    return rewardFor(await this.gamificationInput(email, logs), log.id);
  }

  private async gamificationInput(email: string, logs?: WorkoutLog[]): Promise<GamificationInput> {
    const [profile, weights, allLogs] = await Promise.all([
      this.profiles.get(email), this.weights.findByUser(email), logs ?? this.workouts.findByUser(email),
    ]);
    // « Aujourd'hui » dans le fuseau de l'utilisateur (semaine en cours, mois du défi).
    const today = localClock(new Date(), isValidTimeZone(profile.timeZone) ? profile.timeZone : DEFAULT_TIME_ZONE).date;
    return { logs: allLogs, weights, profile, today };
  }

  /** Corrige les charges / reps d'une séance faite, puis renvoie son récap recalculé (tonnage, records). */
  async updateSets(user: AuthUser, locale: Locale, id: string, edits: SetEdit[]): Promise<WorkoutRecap> {
    const log = await this.workouts.findOne(user.email, id);
    if (!log) throw new NotFoundException('Séance introuvable');
    await this.workouts.save({ ...log, sets: editSets(log.sets, edits) });
    return this.recap(user, locale, id);
  }

  async updateFeedback(email: string, id: string, feedback: Pick<WorkoutLog, 'rating' | 'nextTime' | 'comment'>): Promise<WorkoutLog> {
    const log = await this.workouts.findOne(email, id);
    if (!log) throw new NotFoundException('Séance introuvable');
    return this.workouts.save({ ...log, ...feedback });
  }

}
