/** Appli ouverte depuis l'écran d'accueil (iOS : navigator.standalone ; autres : display-mode). */
export const isInstalled = () =>
  globalThis.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone / iPad (iPadOS se présente comme un Mac tactile). */
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

/** Service worker en production seulement (en dev, Vite sert les modules à la volée). */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service worker non enregistré', e));
}
