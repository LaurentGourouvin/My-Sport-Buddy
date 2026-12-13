<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useTrainingStore } from '../stores/training';

const auth = useAuthStore();
const t = useTrainingStore();
onMounted(() => t.loadDashboard());

const lastWeight = computed(() => t.weights.entries.at(-1)?.weightKg ?? null);
const remaining = computed(() =>
  lastWeight.value && t.profile ? Math.max(0, t.profile.targetWeightKg - lastWeight.value).toFixed(1) : null,
);
const firstName = computed(() => auth.user?.name.split(' ')[0] ?? '');
</script>

<template>
  <h1>Salut {{ firstName }} 👋</h1>
  <div class="grid grid-2">
    <section v-if="t.currentPhase" class="card">
      <span class="chip chip-accent">{{ t.currentPhase.goal }}</span>
      <h2>{{ t.currentPhase.name }}</h2>
      <p class="muted">{{ t.currentPhase.summary }}</p>
      <div class="workouts">
        <RouterLink v-for="w in t.currentPhase.workouts" :key="w.id" :to="`/seance/${w.id}`" class="btn btn-ghost">
          {{ w.name }}
        </RouterLink>
      </div>
    </section>
    <section class="card">
      <h2>Poids</h2>
      <p v-if="lastWeight" class="big">{{ lastWeight }} kg</p>
      <p v-else class="muted">Aucune pesée. Pèse-toi le matin à jeun.</p>
      <p v-if="remaining" class="muted">Encore {{ remaining }} kg jusqu'à l'objectif de {{ t.profile?.targetWeightKg }} kg.</p>
      <RouterLink to="/progression" class="btn">Ajouter une pesée</RouterLink>
    </section>
    <section class="card">
      <h2>Rappels du jour</h2>
      <ul>
        <li>~{{ lastWeight ? Math.round(lastWeight * 2) : 140 }} g de protéines</li>
        <li>3 à 5 g de créatine</li>
        <li>2,5 L d'eau, 7 à 9 h de sommeil</li>
      </ul>
      <RouterLink to="/nutrition">Voir le plan nutrition →</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.workouts { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.big { font-size: 2.25rem; font-weight: 800; margin: 0; color: var(--accent); }
ul { padding-left: 1.1rem; }
</style>
