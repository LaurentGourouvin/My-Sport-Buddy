<script setup lang="ts">
import { onMounted, ref } from 'vue';
import WeightChart from '../components/WeightChart.vue';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
onMounted(() => t.loadDashboard());

const date = ref(new Date().toISOString().slice(0, 10));
const weight = ref<number | null>(null);

async function add() {
  if (!weight.value) return;
  await t.addWeight(date.value, weight.value);
  weight.value = null;
}
</script>

<template>
  <h1>Progression</h1>
  <section class="card">
    <h2>Nouvelle pesée</h2>
    <p class="muted">Le matin, à jeun, après les toilettes. La moyenne de la semaine compte, pas le chiffre du jour.</p>
    <form class="row" @submit.prevent="add">
      <input v-model="date" type="date" aria-label="Date" />
      <input v-model.number="weight" type="number" step="0.1" inputmode="decimal" placeholder="kg" aria-label="Poids en kg" />
      <button class="btn" type="submit">Ajouter</button>
    </form>
  </section>
  <section class="card">
    <h2>Moyenne par semaine</h2>
    <WeightChart v-if="t.weights.weekly.length > 0" :points="t.weights.weekly" :target="t.profile?.targetWeightKg ?? 80" />
    <p v-else class="muted">Pas encore de données.</p>
    <ul class="list">
      <li v-for="w in [...t.weights.weekly].reverse()" :key="w.weekStart">
        <span class="muted">Semaine du {{ new Date(w.weekStart).toLocaleDateString('fr-FR') }}</span>
        <strong>{{ w.avgKg }} kg</strong>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.row .btn { grid-column: 1 / -1; }
@media (min-width: 768px) { .row { grid-template-columns: 1fr 1fr auto; } .row .btn { grid-column: auto; } }
.list { list-style: none; padding: 0; margin: 1rem 0 0; }
.list li { display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px solid var(--surface-2); }
</style>
