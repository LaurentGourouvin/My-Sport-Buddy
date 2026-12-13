<script setup lang="ts">
import { Check } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { GEAR_ICONS, GEARS } from '../services/catalog';
import { enumLabel } from '../services/labels';
import type { Exercise, Gear } from '../services/types';
import { useTrainingStore } from '../stores/training';
import GearFilter from './GearFilter.vue';
import MuscleMap from './MuscleMap.vue';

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
    <ul v-if="shown.length" class="list">
      <li v-for="e in shown" :key="e.id">
        <button type="button" class="alt" :class="{ selected: e.id === selected }" :aria-label="t('alternatives.pick', { name: e.name })" @click="emit('pick', e.id)">
          <MuscleMap :primary="e.primaryMuscles" :secondary="e.secondaryMuscles" compact class="thumb" />
          <span class="body">
            <span class="name">{{ e.name }}</span>
            <span class="muted small">{{ e.equipment }}</span>
            <span class="eyebrow gear"><component :is="GEAR_ICONS[e.gear]" :size="13" /> {{ enumLabel('gear', e.gear) }}</span>
          </span>
          <Check v-if="e.id === selected" :size="20" class="mark" />
        </button>
      </li>
    </ul>
    <p v-else class="muted small">{{ t('alternatives.empty') }}</p>
  </div>
</template>

<style scoped>
.alternatives { display: grid; gap: 0.75rem; }
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
.alt {
  width: 100%; display: flex; align-items: center; gap: 0.8rem; padding: 0.6rem 0.75rem; text-align: left; cursor: pointer;
  color: var(--text); background: var(--surface-2); border: 1px solid transparent; border-radius: var(--radius-sm); font: inherit;
  transition: border-color 0.15s;
}
.alt:hover, .alt:focus-visible { border-color: var(--accent); }
.alt.selected { border-color: var(--accent); }
.thumb { flex: none; width: 54px; padding: 0.25rem; background: var(--bg); border-radius: 10px; }
.body { flex: 1; min-width: 0; display: grid; gap: 0.15rem; }
.name { font-weight: 700; line-height: 1.25; }
.gear { display: inline-flex; align-items: center; gap: 0.3rem; }
.mark { flex: none; color: var(--accent-text); }
</style>
