import { Inject, Injectable, Logger } from '@nestjs/common';
import * as webpush from 'web-push';
import { PushMessage, PushResult, PushSender, PushSubscriptionRecord } from '../../domain/reminder';
import { APP_CONFIG, AppConfig } from '../config';

/** Envoi Web Push signé VAPID (Apple, Google, Mozilla). */
@Injectable()
export class WebPushSender implements PushSender {
  private readonly logger = new Logger(WebPushSender.name);
  readonly enabled: boolean;
  readonly publicKey: string | null;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.enabled = !!config.vapid;
    this.publicKey = config.vapid?.publicKey ?? null;
    if (config.vapid) {
      const { subject, publicKey, privateKey } = config.vapid;
      webpush.setVapidDetails(subject.startsWith('https:') || subject.startsWith('mailto:') ? subject : `mailto:${subject}`, publicKey, privateKey);
    } else {
      this.logger.warn('VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY absents : rappels désactivés.');
    }
  }

  async send(subscription: PushSubscriptionRecord, message: PushMessage): Promise<PushResult> {
    if (!this.enabled) return 'failed';
    try {
      await webpush.sendNotification(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
        JSON.stringify(message),
        { TTL: 4 * 3600, urgency: 'normal' },
      );
      return 'sent';
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return 'gone';
      this.logger.warn(`Notification non envoyée (${status ?? (e as Error).message})`);
      return 'failed';
    }
  }
}
