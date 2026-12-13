<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import ExerciseCard from '../components/ExerciseCard.vue';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
onMounted(() => t.loadCatalog());

const search = ref('');
const muscle = ref('');
const muscles = computed(() => [...new Set(t.exercises.flatMap((e) => e.primaryMuscles))].sort());
const filtered = computed(() =>
  t.exercises.filter(
    (e) =>
      (!muscle.value || e.primaryMuscles.includes(muscle.value) || e.secondaryMuscles.includes(muscle.value)) &&
      (!search.value || `${e.name} ${e.equipment}`.toLowerCase().includes(search.value.toLowerCase())),
  ),
);
</script>

<template>
  <h1>Exercices</h1>
  <div class="filters">
    <input v-model="search" type="search" placeholder="Rechercher (presse, poulie…)" aria-label="Rechercher" />
    <select v-model="muscle" aria-label="Muscle">
      <option value="">Tous les muscles</option>
      <option v-for="m in muscles" :key="m" :value="m">{{ m }}</option>
    </select>
  </div>
  <div class="grid grid-2">
    <ExerciseCard v-for="e in filtered" :key="e.id" :exercise="e" />
  </div>
</template>

<style scoped>
.filters { display: grid; gap: 0.5rem; margin-bottom: 1rem; }
@media (min-width: 768px) { .filters { grid-template-columns: 2fr 1fr; } }
</style>
