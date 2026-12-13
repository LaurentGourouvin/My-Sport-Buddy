import { api } from './api';

/** État des notifications côté serveur pour l'utilisateur. */
export interface PushStatus {
  enabled: boolean;
  publicKey: string | null;
  devices: number;
}

export const fetchPushStatus = () => api<PushStatus>('/push');

/** Fuseau de l'appareil, envoyé avec l'heure du rappel. */
export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Le service worker n'existe qu'en production (services/pwa.ts) : sans lui, pas de notifications. */
async function registration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator) || !('PushManager' in globalThis) || !('Notification' in globalThis)) return undefined;
  return navigator.serviceWorker.getRegistration();
}

export async function pushSupported(): Promise<boolean> {
  return !!(await registration());
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  return (await (await registration())?.pushManager.getSubscription()) ?? null;
}

function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4)).replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(base64), (c) => c.codePointAt(0) ?? 0);
}

/**
 * Abonne cet appareil. À appeler directement depuis un toucher : iOS ne demande la permission qu'à ce moment-là.
 * Renvoie 'denied' si l'utilisateur refuse.
 */
export async function enablePush(publicKey: string): Promise<PushStatus | 'denied'> {
  const reg = await registration();
  if (!reg) throw new Error('Push not supported');
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
  const json = sub.toJSON();
  return api<PushStatus>('/push/subscription', {
    method: 'POST',
    body: JSON.stringify({ endpoint: sub.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth }),
  });
}

export async function disablePush(): Promise<PushStatus> {
  const sub = await currentSubscription();
  if (!sub) return fetchPushStatus();
  const status = await api<PushStatus>('/push/subscription', { method: 'DELETE', body: JSON.stringify({ endpoint: sub.endpoint }) });
  await sub.unsubscribe();
  return status;
}

export const sendTestPush = () => api<{ sent: number }>('/push/test', { method: 'POST' });
