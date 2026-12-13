import { Inject, Injectable } from '@nestjs/common';
import { Locale } from '../domain/locale';
import { WORKOUT_LOG_REPOSITORY, WorkoutLogRepository } from '../domain/progress';
import {
  isTrainingDay, PUSH_SENDER, PUSH_SUBSCRIPTION_REPOSITORY, PushMessage, PushSender, PushSubscriptionRepository,
  REMINDER_PROFILE_REPOSITORY, ReminderProfileRepository, reminderMessage, reminderSlot, testMessage,
} from '../domain/reminder';
import { UserProfile } from '../domain/user';

export interface PushStatus {
  /** Clés VAPID configurées sur le serveur. */
  enabled: boolean;
  publicKey: string | null;
  /** Nombre d'appareils abonnés pour cet utilisateur. */
  devices: number;
}

@Injectable()
export class ReminderService {
  constructor(
    @Inject(PUSH_SENDER) private readonly sender: PushSender,
    @Inject(PUSH_SUBSCRIPTION_REPOSITORY) private readonly subscriptions: PushSubscriptionRepository,
    @Inject(REMINDER_PROFILE_REPOSITORY) private readonly profiles: ReminderProfileRepository,
    @Inject(WORKOUT_LOG_REPOSITORY) private readonly logs: WorkoutLogRepository,
  ) {}

  async status(email: string): Promise<PushStatus> {
    const devices = (await this.subscriptions.findByUser(email)).length;
    return { enabled: this.sender.enabled, publicKey: this.sender.publicKey, devices };
  }

  async subscribe(email: string, sub: { endpoint: string; p256dh: string; auth: string }, locale: Locale): Promise<PushStatus> {
    await this.subscriptions.save({ ...sub, userEmail: email, locale });
    return this.status(email);
  }

  async unsubscribe(email: string, endpoint: string): Promise<PushStatus> {
    const own = (await this.subscriptions.findByUser(email)).some((s) => s.endpoint === endpoint);
    if (own) await this.subscriptions.delete(endpoint);
    return this.status(email);
  }

  /** Notification d'essai sur tous les appareils de l'utilisateur ; renvoie le nombre d'envois réussis. */
  async sendTest(email: string): Promise<{ sent: number }> {
    return { sent: await this.notify(email, testMessage) };
  }

  /** Appelé chaque minute : envoie le rappel du jour aux profils dont l'heure est venue. */
  async tick(now = new Date()): Promise<void> {
    const profiles = await this.profiles.findWithReminders();
    await Promise.all(profiles.map((profile) => this.remind(profile, now)));
  }

  private async remind(profile: UserProfile, now: Date): Promise<void> {
    const clock = reminderSlot(profile, now);
    if (!clock) return;
    // Le jour est traité une seule fois, rappel envoyé ou non (repos, séance déjà faite).
    await this.profiles.markReminded(profile.email, clock.date);
    if (!isTrainingDay(profile, clock) || (await this.trainedOn(profile, clock.date))) return;
    await this.notify(profile.email, (locale) => reminderMessage(locale, profile.firstName, clock.date));
  }

  private async trainedOn(profile: UserProfile, date: string): Promise<boolean> {
    return (await this.logs.findByUser(profile.email)).some((l) => l.date === date);
  }

  private async notify(email: string, message: (locale: Locale) => PushMessage): Promise<number> {
    const subscriptions = await this.subscriptions.findByUser(email);
    const results = await Promise.all(subscriptions.map(async (sub) => {
      const result = await this.sender.send(sub, message(sub.locale));
      if (result === 'gone') await this.subscriptions.delete(sub.endpoint);
      return result;
    }));
    return results.filter((r) => r === 'sent').length;
  }
}
