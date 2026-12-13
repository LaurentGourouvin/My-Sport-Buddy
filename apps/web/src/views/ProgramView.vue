<script setup lang="ts">
import { onMounted } from 'vue';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
onMounted(async () => {
  await t.loadCatalog();
  if (!t.currentPhase) await t.loadDashboard();
});
</script>

<template>
  <h1>Programme sur 12 mois</h1>
  <p class="muted">Hypertrophie d'abord, endurance ensuite. Une semaine de décharge toutes les 6 à 8 semaines.</p>
  <div class="grid">
    <details v-for="p in t.phases" :key="p.id" class="card" :open="p.id === t.currentPhase?.id">
      <summary>
        <strong>{{ p.name }}</strong>
        <span class="muted"> · mois {{ p.startMonth }}<template v-if="p.endMonth !== p.startMonth">–{{ p.endMonth }}</template>
          · {{ p.sessionsPerWeek }} séances/sem.</span>
        <span v-if="p.id === t.currentPhase?.id" class="chip chip-accent">en cours</span>
      </summary>
      <p>{{ p.summary }}</p>
      <p class="notice">{{ p.progression }}</p>
      <div class="grid grid-2 workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${w.id}`" class="card w">
          <h3>{{ w.name }}</h3>
          <p class="muted">{{ w.exercises.length }} exercices</p>
        </RouterLink>
      </div>
    </details>
  </div>
</template>

<style scoped>
summary { cursor: pointer; list-style: none; }
.workouts { margin-top: 0.75rem; }
.w { background: var(--surface-2); color: inherit; text-decoration: none; }
.w h3 { font-size: 1rem; }
.w p { margin: 0; }
</style>
