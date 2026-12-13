<script setup lang="ts">
import { Check } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { GEAR_ICONS } from '../services/catalog';
import { enumLabel } from '../services/labels';
import type { Exercise } from '../services/types';
import MuscleMap from './MuscleMap.vue';

/** Un exercice proposé au choix (alternatives, recherche) : schéma, nom, matériel. */
defineProps<{ exercise: Exercise; selected?: boolean }>();
const emit = defineEmits<{ pick: [id: string] }>();
const { t } = useI18n();
</script>

<template>
  <button type="button" class="option" :class="{ selected }" :aria-label="t('alternatives.pick', { name: exercise.name })" @click="emit('pick', exercise.id)">
    <MuscleMap :primary="exercise.primaryMuscles" :secondary="exercise.secondaryMuscles" compact class="thumb" />
    <span class="body">
      <span class="name">{{ exercise.name }}</span>
      <span class="muted small">{{ exercise.equipment }}</span>
      <span class="eyebrow gear"><component :is="GEAR_ICONS[exercise.gear]" :size="13" /> {{ enumLabel('gear', exercise.gear) }}</span>
    </span>
    <Check v-if="selected" :size="20" class="mark" />
  </button>
</template>

<style scoped>
.option {
  width: 100%; display: flex; align-items: center; gap: 0.8rem; padding: 0.6rem 0.75rem; text-align: left; cursor: pointer;
  color: var(--text); background: var(--surface-2); border: 1px solid transparent; border-radius: var(--radius-sm); font: inherit;
  transition: border-color 0.15s;
}
.option:hover, .option:focus-visible, .option.selected { border-color: var(--accent); }
.thumb { flex: none; width: 54px; padding: 0.25rem; background: var(--bg); border-radius: 10px; }
.body { flex: 1; min-width: 0; display: grid; gap: 0.15rem; }
.name { font-weight: 700; line-height: 1.25; }
.gear { display: inline-flex; align-items: center; gap: 0.3rem; }
.mark { flex: none; color: var(--accent-text); }
</style>
