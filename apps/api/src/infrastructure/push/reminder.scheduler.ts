import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { ReminderService } from '../../application/reminder.service';
import { PUSH_SENDER, PushSender } from '../../domain/reminder';

const EVERY_MINUTE = 60_000;

/** Horloge des rappels : vérifie chaque minute qui doit être prévenu (rien si les clés VAPID manquent). */
@Injectable()
export class ReminderScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ReminderScheduler.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly reminders: ReminderService,
    @Inject(PUSH_SENDER) private readonly sender: PushSender,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.sender.enabled) return;
    this.timer = setInterval(() => void this.run(), EVERY_MINUTE);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.reminders.tick();
    } catch (e) {
      this.logger.error(`Rappels : ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
