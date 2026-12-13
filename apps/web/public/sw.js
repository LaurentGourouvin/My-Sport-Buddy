// Service worker de Reprise : l'appli s'ouvre vite (et même hors ligne) depuis l'écran d'accueil.
// - /api/* n'est jamais intercepté (données, connexion Google) : toujours le réseau.
// - Pages : réseau d'abord, sinon la dernière version de l'appli en cache.
// - /assets/* (noms avec empreinte, immuables) : cache d'abord.
const CACHE = 'reprise-v2';
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirstPage(request) {
  try {
    // no-cache : toujours revalider auprès du serveur, jamais une page périmée du cache HTTP.
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok) await (await caches.open(CACHE)).put('/', response.clone());
    return response;
  } catch {
    return (await caches.match('/')) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') event.respondWith(networkFirstPage(request));
  else if (url.pathname.startsWith('/assets/')) event.respondWith(cacheFirst(request));
});

// Rappels d'entraînement (Web Push) : le serveur envoie { title, body, url }.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = { body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title ?? 'Reprise', {
      body: data.body ?? '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'reprise-reminder',
      data: { url: data.url ?? '/' },
    }),
  );
});

// Toucher la notification : ramène l'appli au premier plan (ou l'ouvre) sur la bonne page.
async function openApp(url) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const existing = windows.find((w) => new URL(w.url).origin === self.location.origin);
  if (!existing) return self.clients.openWindow(url);
  await existing.focus();
  return existing.navigate(url);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openApp(event.notification.data?.url ?? '/'));
});
