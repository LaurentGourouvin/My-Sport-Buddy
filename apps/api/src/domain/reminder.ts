import { Locale } from './locale';
import { UserProfile } from './user';

/** Abonnement Web Push d'un appareil (fourni par le navigateur), avec la langue des rappels. */
export interface PushSubscriptionRecord {
  endpoint: string;
  userEmail: string;
  p256dh: string;
  auth: string;
  locale: Locale;
}

export interface PushSubscriptionRepository {
  findByUser(userEmail: string): Promise<PushSubscriptionRecord[]>;
  save(subscription: PushSubscriptionRecord): Promise<void>;
  delete(endpoint: string): Promise<void>;
}
export const PUSH_SUBSCRIPTION_REPOSITORY = Symbol('PUSH_SUBSCRIPTION_REPOSITORY');

export interface PushMessage {
  title: string;
  body: string;
  /** Page ouverte au toucher de la notification. */
  url: string;
}

/** Envoi d'une notification. `gone` : l'abonnement n'existe plus (appli désinstallée, permission retirée). */
export type PushResult = 'sent' | 'gone' | 'failed';

export interface PushSender {
  readonly enabled: boolean;
  readonly publicKey: string | null;
  send(subscription: PushSubscriptionRecord, message: PushMessage): Promise<PushResult>;
}
export const PUSH_SENDER = Symbol('PUSH_SENDER');

/** Profils dont les rappels sont actifs, et mémoire du dernier jour traité. */
export interface ReminderProfileRepository {
  findWithReminders(): Promise<UserProfile[]>;
  markReminded(email: string, date: string): Promise<void>;
}
export const REMINDER_PROFILE_REPOSITORY = Symbol('REMINDER_PROFILE_REPOSITORY');

export const REMINDER_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Au-delà de ce délai après l'heure choisie (serveur arrêté, redémarrage…), le rappel du jour est abandonné. */
export const REMINDER_WINDOW_MINUTES = 120;
export const DEFAULT_TIME_ZONE = 'Europe/Paris';

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export interface LocalClock {
  /** YYYY-MM-DD dans le fuseau de l'utilisateur. */
  date: string;
  /** 0 = lundi … 6 = dimanche, comme trainingDays. */
  weekday: number;
  /** Minutes depuis minuit. */
  minutes: number;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Date, jour et heure locaux d'un instant dans un fuseau IANA. */
export function localClock(now: Date, timeZone: string): LocalClock {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: WEEKDAYS.indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Jour d'entraînement : un changement ponctuel du calendrier l'emporte (séance ou repos), sinon les jours choisis. */
export function isTrainingDay(profile: Pick<UserProfile, 'trainingDays' | 'dayPlan'>, clock: LocalClock): boolean {
  const override = profile.dayPlan[clock.date];
  if (override) return override !== 'rest';
  return profile.trainingDays.includes(clock.weekday);
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * Journée à traiter maintenant pour ce profil, ou null :
 * l'heure choisie est passée (de moins de REMINDER_WINDOW_MINUTES) et ce jour n'a pas encore été traité.
 * C'est ensuite à l'appelant de vérifier s'il faut vraiment envoyer (jour d'entraînement, séance pas encore faite).
 */
export function reminderSlot(
  profile: Pick<UserProfile, 'reminderTime' | 'timeZone' | 'lastReminderOn'>,
  now: Date,
): LocalClock | null {
  if (!profile.reminderTime || !REMINDER_TIME.test(profile.reminderTime)) return null;
  const clock = localClock(now, isValidTimeZone(profile.timeZone) ? profile.timeZone : DEFAULT_TIME_ZONE);
  const late = clock.minutes - toMinutes(profile.reminderTime);
  if (late < 0 || late > REMINDER_WINDOW_MINUTES || profile.lastReminderOn === clock.date) return null;
  return clock;
}

const MESSAGES: Record<Locale, { title: string; bodies: string[]; test: string }> = {
  fr: {
    title: "C'est jour d'entraînement",
    bodies: [
      '{prenom}ta séance t’attend. On y va ?',
      '{prenom}petit rappel : séance prévue aujourd’hui.',
      '{prenom}chaque séance compte. La tienne est au programme aujourd’hui.',
    ],
    test: 'Les rappels sont bien activés sur cet appareil.',
  },
  en: {
    title: 'Training day',
    bodies: [
      '{prenom}your session is waiting. Ready?',
      '{prenom}quick reminder: you have a session planned today.',
      '{prenom}every session counts. Yours is on the plan today.',
    ],
    test: 'Reminders are switched on for this device.',
  },
  it: {
    title: 'Giorno di allenamento',
    bodies: [
      '{prenom}la tua seduta ti aspetta. Si parte?',
      '{prenom}piccolo promemoria: oggi hai una seduta in programma.',
      '{prenom}ogni seduta conta. Oggi tocca alla tua.',
    ],
    test: 'I promemoria sono attivi su questo dispositivo.',
  },
};

/** Texte du rappel, qui varie selon le jour ; le prénom ouvre la phrase s'il est connu. */
export function reminderMessage(locale: Locale, firstName: string | null, date: string): PushMessage {
  const { title, bodies } = MESSAGES[locale];
  const day = Number(date.slice(8, 10));
  const name = firstName?.trim();
  const body = bodies[day % bodies.length].replace('{prenom}', name ? `${name}, ` : '');
  return { title, body: name ? body : body.charAt(0).toUpperCase() + body.slice(1), url: '/' };
}

export function testMessage(locale: Locale): PushMessage {
  return { title: 'Reprise', body: MESSAGES[locale].test, url: '/reglages' };
}
