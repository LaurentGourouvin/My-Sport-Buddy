<script setup lang="ts">
import { ChevronRight } from '@lucide/vue';
import { enumLabel } from '../services/labels';
import type { Exercise } from '../services/types';
import DisciplineIcon from './DisciplineIcon.vue';
import MuscleMap from './MuscleMap.vue';

defineProps<{ exercise: Exercise }>();
</script>

<template>
  <RouterLink :to="`/exercices/${exercise.id}`" class="card ex">
    <MuscleMap :primary="exercise.primaryMuscles" :secondary="exercise.secondaryMuscles" compact class="thumb" />
    <div class="body">
      <span class="eyebrow cat"><DisciplineIcon :discipline="exercise.discipline" :size="13" /> {{ enumLabel('discipline', exercise.discipline) }} · {{ enumLabel('category', exercise.category) }}</span>
      <h3>{{ exercise.name }}</h3>
      <p class="muted small">{{ exercise.equipment }}</p>
      <div class="row wrap tags">
        <span v-for="m in exercise.primaryMuscles" :key="m" class="chip chip-accent">{{ enumLabel('muscle', m) }}</span>
      </div>
    </div>
    <ChevronRight :size="20" class="chev" />
  </RouterLink>
</template>

<style scoped>
.ex { display: flex; gap: 0.9rem; align-items: center; color: inherit; transition: border-color 0.15s, transform 0.15s; }
.ex:hover { border-color: var(--accent); transform: translateY(-1px); }
.thumb { flex: none; width: 96px; padding: 0.4rem; background: var(--bg); border-radius: 12px; }
.body { flex: 1; min-width: 0; display: grid; gap: 0.25rem; }
.cat { display: inline-flex; align-items: center; gap: 0.3rem; }
h3 { font-size: 1.02rem; }
.tags { margin-top: 0.2rem; gap: 0.3rem; }
.chev { color: var(--muted); flex: none; }
</style>
