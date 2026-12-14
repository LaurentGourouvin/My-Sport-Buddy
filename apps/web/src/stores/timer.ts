import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { countdownBeep, finalBeep } from '../services/sound';

export type TimerMode = 'rest' | 'work';

/** Bips du décompte : une par seconde sur les dernières secondes. */
const COUNTDOWN_SECONDS = 3;
/** Le chrono terminé (« GO ! ») se ferme seul après ce délai : on enchaîne sans toucher l'appli. */
const AUTO_CLOSE_MS = 2500;

/**
 * Chrono de repos ou d'effort (gainage, cardio…). Basé sur un horodatage de fin (et pas sur un compteur) pour rester juste
 * même si l'écran du téléphone se met en veille.
 */
export const useTimerStore = defineStore('timer', () => {
  const duration = ref(0);
  const endsAt = ref<number | null>(null);
  const pausedRemaining = ref<number | null>(null);
  const label = ref('');
  const now = ref(Date.now());
  const finished = ref(false);
  const mode = ref<TimerMode>('rest');
  let interval: number | undefined;
  /** Appelé à la fin du chrono (ex. : valider la série puis lancer le repos). */
  let onDone: (() => void) | null = null;
  /** Dernière seconde du décompte déjà bipée (évite deux bips pour la même seconde). */
  let lastBeep = COUNTDOWN_SECONDS + 1;
  let closeTimeout: number | undefined;

  const remaining = computed(() => {
    if (pausedRemaining.value !== null) return pausedRemaining.value;
    if (endsAt.value === null) return 0;
    return Math.max(0, (endsAt.value - now.value) / 1000);
  });
  const active = computed(() => endsAt.value !== null || pausedRemaining.value !== null);
  const paused = computed(() => pausedRemaining.value !== null);
  const ratio = computed(() => (duration.value ? remaining.value / duration.value : 0));

  function tick() {
    now.value = Date.now();
    if (endsAt.value === null) return;
    if (now.value >= endsAt.value) {
      endsAt.value = null;
      finished.value = true;
      notify();
      stopTicking();
      const cb = onDone;
      onDone = null;
      cb?.();
      if (finished.value) closeTimeout = window.setTimeout(close, AUTO_CLOSE_MS);
      return;
    }
    const second = Math.ceil(remaining.value);
    if (second <= COUNTDOWN_SECONDS && second < lastBeep) {
      lastBeep = second;
      countdownBeep();
    }
  }
  /** Ferme le « GO ! » s'il est toujours affiché (un autre chrono a pu démarrer entre-temps). */
  function close() {
    if (finished.value) finished.value = false;
  }
  function startTicking() {
    stopTicking();
    interval = window.setInterval(tick, 250);
  }
  function stopTicking() {
    if (interval) window.clearInterval(interval);
    interval = undefined;
  }

  function start(seconds: number, text = 'Repos', options: { mode?: TimerMode; onDone?: () => void } = {}) {
    mode.value = options.mode ?? 'rest';
    onDone = options.onDone ?? null;
    duration.value = seconds;
    label.value = text;
    finished.value = false;
    window.clearTimeout(closeTimeout);
    lastBeep = COUNTDOWN_SECONDS + 1;
    pausedRemaining.value = null;
    endsAt.value = Date.now() + seconds * 1000;
    now.value = Date.now();
    startTicking();
  }
  function add(seconds: number) {
    if (pausedRemaining.value !== null) {
      pausedRemaining.value = Math.max(0, pausedRemaining.value + seconds);
    } else if (endsAt.value !== null) {
      endsAt.value = Math.max(Date.now(), endsAt.value + seconds * 1000);
    }
    duration.value = Math.max(duration.value + seconds, 1);
    lastBeep = COUNTDOWN_SECONDS + 1; // le décompte rebipe si on a rajouté du temps
  }
  function togglePause() {
    if (pausedRemaining.value !== null) {
      endsAt.value = Date.now() + pausedRemaining.value * 1000;
      pausedRemaining.value = null;
      startTicking();
    } else if (endsAt.value !== null) {
      pausedRemaining.value = remaining.value;
      endsAt.value = null;
      stopTicking();
    }
  }
  function stop() {
    onDone = null;
    window.clearTimeout(closeTimeout);
    endsAt.value = null;
    pausedRemaining.value = null;
    finished.value = false;
    stopTicking();
  }

  function notify() {
    navigator.vibrate?.([300, 150, 300]);
    finalBeep();
  }

  return { duration, remaining, active, paused, finished, ratio, label, mode, start, add, togglePause, stop };
});
