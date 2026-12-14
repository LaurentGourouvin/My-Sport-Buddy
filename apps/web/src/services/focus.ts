/**
 * Écran de séance « concentré » : écran gardé allumé (pour entendre les bips du repos sans toucher le téléphone)
 * et plein écran là où le navigateur le permet (Android, tablette). Sur iPhone, l'appli installée est déjà
 * en plein écran et Safari ne permet pas de cacher ses barres : seul l'écran allumé s'applique.
 */
let wakeLock: WakeLockSentinel | null = null;
let wanted = false;

async function requestWakeLock(): Promise<void> {
  if (!wanted || wakeLock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => (wakeLock = null));
  } catch {
    wakeLock = null; // refusé (batterie faible…) : la séance marche quand même
  }
}

// Le verrou est rendu quand l'appli passe en arrière-plan : on le reprend au retour.
document.addEventListener('visibilitychange', () => void requestWakeLock());

const touchDevice = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;

/** Garde l'écran allumé tant que la séance est affichée. */
export function keepScreenOn(): void {
  wanted = true;
  void requestWakeLock();
}

/** À appeler depuis un toucher (le plein écran l'exige). */
export function enterFocus(): void {
  keepScreenOn();
  const root = document.documentElement;
  if (touchDevice() && document.fullscreenEnabled && !document.fullscreenElement) {
    root.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
  }
}

export function exitFocus(): void {
  wanted = false;
  wakeLock?.release().catch(() => undefined);
  wakeLock = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
}
