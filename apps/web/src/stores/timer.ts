import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export type TimerMode = 'rest' | 'work';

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
    if (endsAt.value !== null && now.value >= endsAt.value) {
      endsAt.value = null;
      finished.value = true;
      notify();
      stopTicking();
      const cb = onDone;
      onDone = null;
      cb?.();
    }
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
    endsAt.value = null;
    pausedRemaining.value = null;
    finished.value = false;
    stopTicking();
  }

  function notify() {
    navigator.vibrate?.([300, 150, 300]);
    try {
      const ctx = new AudioContext();
      [0, 0.25, 0.5].forEach((t) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.2);
      });
    } catch {
      /* son indisponible : la vibration suffit */
    }
  }

  return { duration, remaining, active, paused, finished, ratio, label, mode, start, add, togglePause, stop };
});
