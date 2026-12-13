<script setup lang="ts">
import { Search, SearchX } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import CategoryIcon from '../components/CategoryIcon.vue';
import ExerciseCard from '../components/ExerciseCard.vue';
import PageHeader from '../components/PageHeader.vue';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
onMounted(() => t.loadCatalog());

const search = ref('');
const muscle = ref('');
const category = ref('');
const muscles = computed(() => [...new Set(t.exercises.flatMap((e) => e.primaryMuscles))].sort());
const categories = computed(() => [...new Set(t.exercises.map((e) => e.category))]);
const filtered = computed(() =>
  t.exercises.filter(
    (e) =>
      (!muscle.value || e.primaryMuscles.includes(muscle.value) || e.secondaryMuscles.includes(muscle.value)) &&
      (!category.value || e.category === category.value) &&
      (!search.value || `${e.name} ${e.equipment}`.toLowerCase().includes(search.value.toLowerCase())),
  ),
);
</script>

<template>
  <PageHeader eyebrow="Bibliothèque" title="Exercices" :subtitle="`${t.exercises.length} exercices sur les machines et le matériel d'une salle Keepcool.`" />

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
    <button class="chip" :class="{ on: !category }" @click="category = ''">Tout</button>
    <button v-for="c in categories" :key="c" class="chip" :class="{ on: category === c }" @click="category = c">
      <CategoryIcon :category="c" :size="14" /> {{ c }}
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
.cats { gap: 0.35rem; margin-bottom: 1rem; text-transform: capitalize; }
</style>
