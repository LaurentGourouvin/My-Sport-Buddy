<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { GEARS } from '../services/catalog';
import type { Exercise, Gear } from '../services/types';
import { useTrainingStore } from '../stores/training';
import ExerciseOption from './ExerciseOption.vue';
import GearFilter from './GearFilter.vue';

/**
 * Exercices équivalents à `exercise` (mêmes muscles), filtrables par matériel.
 * Sert à la fiche d'un exercice et au changement d'exercice pendant une séance.
 */
const props = defineProps<{ exercise: Exercise; selected?: string; initialGear?: Gear }>();
const emit = defineEmits<{ pick: [id: string] }>();
const { t } = useI18n();
const training = useTrainingStore();

const alternatives = computed(() =>
  props.exercise.alternatives.map((id) => training.exerciseById(id)).filter((e): e is Exercise => !!e),
);
/** Filtres utiles seulement : un type de matériel sans alternative n'a pas de bouton. */
const gears = computed(() => GEARS.filter((g) => alternatives.value.some((e) => e.gear === g)));
const gear = ref<Gear | ''>(props.initialGear && gears.value.includes(props.initialGear) ? props.initialGear : '');
const shown = computed(() => alternatives.value.filter((e) => !gear.value || e.gear === gear.value));
</script>

<template>
  <div class="alternatives">
    <GearFilter v-if="gears.length > 1" v-model="gear" :gears="gears" :all-label="t('alternatives.all')" />
    <ul v-if="shown.length" class="options">
      <li v-for="e in shown" :key="e.id"><ExerciseOption :exercise="e" :selected="e.id === selected" @pick="emit('pick', $event)" /></li>
    </ul>
    <p v-else class="muted small">{{ t('alternatives.empty') }}</p>
  </div>
</template>

<style scoped>
.alternatives { display: grid; gap: 0.75rem; }
.options { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
</style>
