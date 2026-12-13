<script setup lang="ts">
import { Plus, Search, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import type { Exercise } from '../services/types';
import MuscleMap from './MuscleMap.vue';

const props = defineProps<{ exercises: Exercise[] }>();
const emit = defineEmits<{ pick: [exercise: Exercise]; close: [] }>();

const search = ref('');
const muscle = ref('');
const muscles = computed(() => [...new Set(props.exercises.flatMap((e) => e.primaryMuscles))].sort());
const filtered = computed(() =>
  props.exercises.filter(
    (e) =>
      (!muscle.value || e.primaryMuscles.includes(muscle.value)) &&
      (!search.value || `${e.name} ${e.equipment}`.toLowerCase().includes(search.value.toLowerCase())),
  ),
);
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="sheet" role="dialog" aria-label="Choisir un exercice">
      <header class="row between">
        <h2>Ajouter un exercice</h2>
        <button class="icon-btn" aria-label="Fermer" @click="emit('close')"><X :size="18" /></button>
      </header>
      <div class="search">
        <Search :size="18" />
        <input v-model="search" type="search" placeholder="Presse, poulie, curl…" aria-label="Rechercher" />
      </div>
      <div class="row wrap chips">
        <button class="chip" :class="{ on: !muscle }" @click="muscle = ''">Tous</button>
        <button v-for="m in muscles" :key="m" class="chip" :class="{ on: muscle === m }" @click="muscle = m">{{ m }}</button>
      </div>
      <ul class="list">
        <li v-for="e in filtered" :key="e.id">
          <button class="item" @click="emit('pick', e)">
            <MuscleMap :primary="e.primaryMuscles" :secondary="e.secondaryMuscles" compact class="thumb" />
            <span class="txt"><strong>{{ e.name }}</strong><span class="muted small">{{ e.equipment }}</span></span>
            <Plus :size="20" class="plus" />
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / 0.6); display: grid; align-items: end; }
.sheet {
  background: var(--surface); border-top-left-radius: 22px; border-top-right-radius: 22px; border: 1px solid var(--border);
  max-height: 88vh; display: grid; grid-template-rows: auto auto auto 1fr; gap: 0.75rem; padding: 1rem;
}
@media (min-width: 720px) {
  .overlay { place-items: center; }
  .sheet { width: 600px; border-radius: 22px; max-height: 80vh; }
}
.search { position: relative; }
.search svg { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.5rem; }
.chips { gap: 0.35rem; }
.list { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: grid; gap: 0.4rem; }
.item {
  width: 100%; display: flex; align-items: center; gap: 0.75rem; text-align: left; font: inherit; color: inherit;
  background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.5rem 0.75rem; cursor: pointer;
}
.item:hover { border-color: var(--accent); }
.thumb { width: 64px; flex: none; }
.txt { flex: 1; display: grid; }
.plus { color: var(--accent); }
</style>
