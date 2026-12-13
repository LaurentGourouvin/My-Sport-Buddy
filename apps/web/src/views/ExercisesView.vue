<script setup lang="ts">
import { Search, SearchX } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import DisciplineIcon from '../components/DisciplineIcon.vue';
import ExerciseCard from '../components/ExerciseCard.vue';
import PageHeader from '../components/PageHeader.vue';
import { DISCIPLINES } from '../services/catalog';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
onMounted(() => t.loadCatalog());

const search = ref('');
const muscle = ref('');
const discipline = ref('');
const muscles = computed(() => [...new Set(t.exercises.flatMap((e) => e.primaryMuscles))].sort());
const filtered = computed(() =>
  t.exercises.filter(
    (e) =>
      (!muscle.value || e.primaryMuscles.includes(muscle.value) || e.secondaryMuscles.includes(muscle.value)) &&
      (!discipline.value || e.discipline === discipline.value) &&
      (!search.value || `${e.name} ${e.equipment}`.toLowerCase().includes(search.value.toLowerCase())),
  ),
);
</script>

<template>
  <PageHeader eyebrow="Bibliothèque" title="Exercices" :subtitle="`${t.exercises.length} exercices : musculation en salle, CrossFit, course à pied, vélo et cardio.`" />

  <div class="filters">
    <div class="search">
      <Search :size="18" />
      <input v-model="search" type="search" placeholder="Presse, poulie, curl…" aria-label="Rechercher un exercice" />
    </div>
    <select v-model="muscle" aria-label="Filtrer par muscle">
      <option value="">Tous les muscles</option>
      <option v-for="m in muscles" :key="m" :value="m">{{ m }}</option>
    </select>
  </div>
  <div class="row wrap cats">
    <button class="chip" :class="{ on: !discipline }" @click="discipline = ''">Tout ({{ t.exercises.length }})</button>
    <button v-for="d in DISCIPLINES" :key="d.id" class="chip" :class="{ on: discipline === d.id }" @click="discipline = d.id">
      <DisciplineIcon :discipline="d.id" :size="14" /> {{ d.label }}
    </button>
  </div>

  <div v-if="filtered.length" class="grid grid-2">
    <ExerciseCard v-for="e in filtered" :key="e.id" :exercise="e" />
  </div>
  <div v-else class="card empty"><SearchX :size="32" /><p>Aucun exercice ne correspond.</p></div>
</template>

<style scoped>
.filters { display: grid; gap: 0.5rem; margin-bottom: 0.75rem; }
@media (min-width: 720px) { .filters { grid-template-columns: 2fr 1fr; } }
.search { position: relative; }
.search svg { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.6rem; }
.cats { gap: 0.35rem; margin-bottom: 1rem; }
.cats .chip { min-height: 36px; padding: 0 0.85rem; font-size: 0.85rem; }
</style>
