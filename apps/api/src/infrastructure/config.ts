export interface AppConfig {
  port: number;
  appUrl: string;
  allowedEmails: string[];
  /** Connexion sans Google, uniquement hors production. */
  devLoginEmail: string | null;
  jwtSecret: string;
  google: { clientId: string; clientSecret: string; callbackUrl: string };
  /** Clés VAPID des notifications (npx web-push generate-vapid-keys). Absentes = rappels désactivés. */
  vapid: { publicKey: string; privateKey: string; subject: string } | null;
  /** Dossier des photos de progression (volume Docker en production). */
  photosDir: string;
  db: { host: string; port: number; user: string; password: string; name: string; sync: boolean };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const appUrl = env.APP_URL ?? 'http://localhost:5173';
  return {
    port: Number(env.PORT ?? 3000),
    appUrl,
    allowedEmails: (env.ALLOWED_EMAILS ?? '').split(',').map((e) => e.trim()).filter(Boolean),
    devLoginEmail: env.NODE_ENV !== 'production' && env.DEV_LOGIN_EMAIL ? env.DEV_LOGIN_EMAIL.trim() : null,
    jwtSecret: env.JWT_SECRET ?? 'dev-only-secret-change-me',
    google: {
      clientId: env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: env.GOOGLE_CLIENT_SECRET ?? '',
      callbackUrl: env.GOOGLE_CALLBACK_URL ?? `${appUrl}/api/auth/google/callback`,
    },
    vapid: env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
      ? { publicKey: env.VAPID_PUBLIC_KEY.trim(), privateKey: env.VAPID_PRIVATE_KEY.trim(), subject: env.VAPID_SUBJECT?.trim() || (appUrl.startsWith('https:') ? appUrl : 'mailto:admin@example.com') }
      : null,
    photosDir: env.PHOTOS_DIR?.trim() || 'data/photos',
    db: {
      host: env.DB_HOST ?? 'localhost',
      port: Number(env.DB_PORT ?? 5432),
      user: env.POSTGRES_USER ?? 'sport',
      password: env.POSTGRES_PASSWORD ?? 'sport',
      name: env.POSTGRES_DB ?? 'sport',
      sync: (env.DB_SYNC ?? 'true') === 'true',
    },
  };
}

export const APP_CONFIG = Symbol('APP_CONFIG');
