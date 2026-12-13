<script setup lang="ts">
import type { Exercise } from '../services/types';
defineProps<{ exercise: Exercise }>();
</script>

<template>
  <RouterLink :to="`/exercices/${exercise.id}`" class="card ex">
    <div class="top">
      <h3>{{ exercise.name }}</h3>
      <span class="chip">{{ exercise.category }}</span>
    </div>
    <p class="muted equip">{{ exercise.equipment }}</p>
    <div>
      <span v-for="m in exercise.primaryMuscles" :key="m" class="chip chip-accent">{{ m }}</span>
      <span v-for="m in exercise.secondaryMuscles" :key="m" class="chip">{{ m }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.ex { display: block; color: inherit; text-decoration: none; transition: border-color 0.15s; }
.ex:hover { border-color: var(--accent); }
.top { display: flex; justify-content: space-between; gap: 0.5rem; align-items: flex-start; }
h3 { font-size: 1rem; }
.equip { margin: 0 0 0.5rem; font-size: 0.9rem; }
</style>
