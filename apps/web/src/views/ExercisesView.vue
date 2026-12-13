<script setup lang="ts">
import { Search, SearchX } from '@lucide/vue';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import DisciplineIcon from '../components/DisciplineIcon.vue';
import ExerciseCard from '../components/ExerciseCard.vue';
import GearFilter from '../components/GearFilter.vue';
import PageHeader from '../components/PageHeader.vue';
import { useExerciseFilter } from '../composables/useExerciseFilter';
import { DISCIPLINES } from '../services/catalog';
import { enumLabel } from '../services/labels';
import { useTrainingStore } from '../stores/training';

const training = useTrainingStore();
const { t } = useI18n();
onMounted(() => training.loadCatalog());
const { search, muscle, discipline, gear, muscles, filtered } = useExerciseFilter(computed(() => training.exercises), { includeSecondary: true });
</script>

<template>
  <PageHeader :eyebrow="t('exercises.eyebrow')" :title="t('exercises.title')" :subtitle="t('exercises.subtitle', { n: training.exercises.length })" />

  <div class="filters">
    <div class="search">
      <Search :size="18" />
      <input v-model="search" type="search" :placeholder="t('exercises.searchPlaceholder')" :aria-label="t('exercises.searchLabel')" />
    </div>
    <select v-model="muscle" :aria-label="t('exercises.muscleFilter')">
      <option value="">{{ t('picker.allMuscles') }}</option>
      <option v-for="m in muscles" :key="m" :value="m">{{ enumLabel('muscle', m) }}</option>
    </select>
  </div>
  <div class="row wrap cats">
    <button class="chip" :class="{ on: !discipline }" @click="discipline = ''">{{ t('exercises.allCount', { n: training.exercises.length }) }}</button>
    <button v-for="d in DISCIPLINES" :key="d" class="chip" :class="{ on: discipline === d }" @click="discipline = d">
      <DisciplineIcon :discipline="d" :size="14" /> {{ enumLabel('discipline', d) }}
    </button>
  </div>
  <GearFilter v-model="gear" class="gears" />

  <div v-if="filtered.length" class="grid grid-2">
    <ExerciseCard v-for="e in filtered" :key="e.id" :exercise="e" />
  </div>
  <div v-else class="card empty"><SearchX :size="32" /><p>{{ t('exercises.none') }}</p></div>
</template>

<style scoped>
.filters { display: grid; gap: 0.5rem; margin-bottom: 0.75rem; }
@media (min-width: 720px) { .filters { grid-template-columns: 2fr 1fr; } }
.search { position: relative; }
.search svg { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.6rem; }
.cats { gap: 0.35rem; margin-bottom: 0.5rem; }
.gears { margin-bottom: 1rem; }
.cats .chip { min-height: 36px; padding: 0 0.85rem; font-size: 0.85rem; }
</style>
