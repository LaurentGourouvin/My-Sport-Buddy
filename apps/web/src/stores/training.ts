import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../services/api';
import type { Exercise, Phase, ProgramTemplate, UserProfile, WeightHistory } from '../services/types';

export const useTrainingStore = defineStore('training', () => {
  const exercises = ref<Exercise[]>([]);
  const phases = ref<Phase[]>([]);
  const templates = ref<ProgramTemplate[]>([]);
  const currentPhase = ref<Phase | null>(null);
  const profile = ref<UserProfile | null>(null);
  const weights = ref<WeightHistory>({ entries: [], weekly: [] });

  /** `force` : recharge (ex. après un changement de langue, les contenus étant traduits par l'API). */
  async function loadCatalog(force = false) {
    if (exercises.value.length && !force) return;
    [exercises.value, phases.value, templates.value] = await Promise.all([
      api<Exercise[]>('/exercises'),
      api<Phase[]>('/programs'),
      api<ProgramTemplate[]>('/program-templates'),
    ]);
  }
  async function loadDashboard() {
    [currentPhase.value, profile.value, weights.value] = await Promise.all([
      api<Phase>('/programs/current'),
      api<UserProfile>('/profile'),
      api<WeightHistory>('/weights'),
    ]);
  }
  async function saveProfile(patch: Partial<UserProfile>) {
    profile.value = await api<UserProfile>('/profile', { method: 'PATCH', body: JSON.stringify(patch) });
  }
  async function addWeight(date: string, weightKg: number) {
    await api('/weights', { method: 'POST', body: JSON.stringify({ date, weightKg }) });
    weights.value = await api<WeightHistory>('/weights');
  }
  const exerciseById = (id: string) => exercises.value.find((e) => e.id === id);

  return { exercises, phases, templates, currentPhase, profile, weights, loadCatalog, loadDashboard, saveProfile, addWeight, exerciseById };
});
