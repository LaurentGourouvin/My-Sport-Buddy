import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import type { WorkoutRecap } from '../services/types';

export interface SetState { weightKg: number | null; reps: number | null; done: boolean }

export interface ActiveSession {
  key: string; // `${programId}/${workoutId}`
  workoutName: string;
  programName: string;
  startedAt: string;
  sets: Record<string, SetState[]>;
  /** Exercices remplacés pour cette séance : position dans la séance → id de l'exercice fait à la place. */
  swaps?: Record<string, string>;
}

export interface SessionResult extends WorkoutRecap { programName: string }

const ACTIVE_KEY = 'session.active';
const RESULT_KEY = 'session.result';
const read = <T>(storage: Storage, key: string): T | null => {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
};

/** Séance en cours : gardée dans le navigateur pour survivre à un rechargement ou à la mise en veille. */
export const useSessionStore = defineStore('session', () => {
  const active = ref<ActiveSession | null>(read(localStorage, ACTIVE_KEY));
  const result = ref<SessionResult | null>(read(sessionStorage, RESULT_KEY));

  watch(active, (v) => (v ? localStorage.setItem(ACTIVE_KEY, JSON.stringify(v)) : localStorage.removeItem(ACTIVE_KEY)), { deep: true });
  watch(result, (v) => (v ? sessionStorage.setItem(RESULT_KEY, JSON.stringify(v)) : sessionStorage.removeItem(RESULT_KEY)));

  /** `sets` : charges déjà notées avant le lancement (résistance des élastiques…). */
  function start(key: string, workoutName: string, programName: string, swaps: Record<string, string> = {}, sets: Record<string, SetState[]> = {}) {
    active.value = { key, workoutName, programName, startedAt: new Date().toISOString(), sets, swaps };
  }
  function cancel() {
    active.value = null;
  }
  const isActive = (key: string) => active.value?.key === key;

  return { active, result, start, cancel, isActive };
});
