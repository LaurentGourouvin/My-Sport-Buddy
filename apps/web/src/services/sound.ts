/**
 * Bips du chrono (Web Audio). Un seul contexte audio pour toute l'appli : iOS le crée « suspendu » et ne le réveille
 * que pendant un toucher. On le déverrouille donc au lancement de la séance et à chaque série validée, pour que
 * les bips joués plus tard par le chrono (sans toucher) soient audibles.
 */
let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    return ctx;
  } catch {
    return null; // pas de Web Audio : la vibration suffit
  }
}

/** À appeler depuis un toucher (clic, validation de série). */
export function unlockAudio(): void {
  const audio = context();
  if (!audio || audio.state === 'running') return;
  audio.resume().catch(() => undefined);
  // iOS : un son muet joué pendant le toucher débloque la sortie audio.
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  gain.gain.value = 0;
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.01);
}

/** Un bip court ; `delay` en secondes. */
export function beep(frequency: number, seconds: number, delay = 0): void {
  const audio = context();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume().catch(() => undefined);
  const at = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.3, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + seconds);
}

/** Décompte : un bip par seconde sur les 3 dernières. */
export const countdownBeep = () => beep(880, 0.15);

/** Fin du chrono : bip long et plus aigu. */
export const finalBeep = () => beep(1320, 0.6);
