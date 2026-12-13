/** Appli ouverte depuis l'écran d'accueil (iOS : navigator.standalone ; autres : display-mode). */
export const isInstalled = () =>
  globalThis.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone / iPad (iPadOS se présente comme un Mac tactile). */
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

/** Service worker en production seulement (en dev, Vite sert les modules à la volée). */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // Nouvelle version déployée : le nouveau service worker prend la main, on recharge une fois pour l'afficher.
  // (Pas au tout premier enregistrement : la page n'avait alors aucun contrôleur.)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    globalThis.location.reload();
  });
  navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      // L'appli installée reste souvent ouverte en arrière-plan : on vérifie aussi au retour au premier plan.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => undefined);
      });
    })
    .catch((e) => console.warn('Service worker non enregistré', e));
}
