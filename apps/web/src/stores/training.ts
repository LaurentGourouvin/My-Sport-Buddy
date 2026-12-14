import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { api } from '../services/api';
import { useAuthStore } from './auth';
import type { Exercise, Phase, ProgramTemplate, UserProfile, WeightHistory } from '../services/types';

export const useTrainingStore = defineStore('training', () => {
  const exercises = ref<Exercise[]>([]);
  const phases = ref<Phase[]>([]);
  const templates = ref<ProgramTemplate[]>([]);
  /** Phase en cours de chaque plan intégré (salle, élastiques). */
  const currentPhases = ref<Phase[]>([]);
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
    [currentPhases.value, profile.value, weights.value] = await Promise.all([
      api<Phase[]>('/programs/current'),
      api<UserProfile>('/profile'),
      api<WeightHistory>('/weights'),
    ]);
  }
  /** Profil seul (garde de navigation : accueil à faire ?). */
  async function loadProfile(force = false) {
    if (!profile.value || force) profile.value = await api<UserProfile>('/profile');
    return profile.value;
  }
  async function saveProfile(patch: Partial<UserProfile>) {
    profile.value = await api<UserProfile>('/profile', { method: 'PATCH', body: JSON.stringify(patch) });
  }
  /** Commence une phase du plan 12 mois aujourd'hui (avant la date, ou retour en arrière) ; l'historique ne bouge pas. */
  async function startPhase(planId: string, phaseId: string) {
    profile.value = await api<UserProfile>('/profile/phase', { method: 'PUT', body: JSON.stringify({ planId, phaseId }) });
    currentPhases.value = await api<Phase[]>('/programs/current');
  }
  async function addWeight(date: string, weightKg: number) {
    await api('/weights', { method: 'POST', body: JSON.stringify({ date, weightKg }) });
    weights.value = await api<WeightHistory>('/weights');
  }
  /** Prénom affiché : celui du profil, sinon le premier mot du nom Google (même règle que l'API). */
  const firstName = computed(() => profile.value?.firstName?.trim() || useAuthStore().user?.name.trim().split(/\s+/)[0] || '');
  const exerciseById = (id: string) => exercises.value.find((e) => e.id === id);
  const phasesOf = (planId: string) => phases.value.filter((p) => p.planId === planId);
  const currentPhaseOf = (planId: string) => currentPhases.value.find((p) => p.planId === planId) ?? null;

  return { exercises, phases, templates, currentPhases, phasesOf, currentPhaseOf, profile, weights, firstName, loadCatalog, loadDashboard, loadProfile, saveProfile, startPhase, addWeight, exerciseById };
});
