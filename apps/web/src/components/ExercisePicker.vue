<script setup lang="ts">
import { Check, Plus, Search, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { DISCIPLINES } from '../services/catalog';
import type { Exercise } from '../services/types';
import DisciplineIcon from './DisciplineIcon.vue';
import MuscleMap from './MuscleMap.vue';

/** Sélecteur d'exercices : reste ouvert pour en ajouter plusieurs d'affilée. */
const props = defineProps<{ exercises: Exercise[]; target: string; alreadyIn: string[] }>();
const emit = defineEmits<{ pick: [exercise: Exercise]; close: [] }>();

const search = ref('');
const muscle = ref('');
const discipline = ref('');
const added = ref<string[]>([]);
const muscles = computed(() => [...new Set(props.exercises.flatMap((e) => e.primaryMuscles))].sort());
const filtered = computed(() =>
  props.exercises.filter(
    (e) =>
      (!discipline.value || e.discipline === discipline.value) &&
      (!muscle.value || e.primaryMuscles.includes(muscle.value)) &&
      (!search.value || `${e.name} ${e.equipment}`.toLowerCase().includes(search.value.toLowerCase())),
  ),
);
const isIn = (id: string) => added.value.includes(id) || props.alreadyIn.includes(id);

function pick(e: Exercise) {
  emit('pick', e);
  added.value.push(e.id);
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="sheet" role="dialog" aria-label="Choisir des exercices">
      <header class="row between">
        <div>
          <p class="eyebrow">Ajouter à « {{ target }} »</p>
          <h2>Choisis tes exercices</h2>
        </div>
        <button class="icon-btn" aria-label="Fermer" @click="emit('close')"><X :size="18" /></button>
      </header>
      <p class="muted small">Touche un exercice pour l'ajouter. Tu peux en ajouter plusieurs, puis appuie sur « Terminé ».</p>
      <div class="filters">
        <div class="search">
          <Search :size="18" />
          <input v-model="search" type="search" placeholder="Rechercher…" aria-label="Rechercher" />
        </div>
        <select v-model="muscle" aria-label="Muscle">
          <option value="">Tous les muscles</option>
          <option v-for="m in muscles" :key="m" :value="m">{{ m }}</option>
        </select>
      </div>
      <div class="row chips">
        <button class="chip" :class="{ on: !discipline }" @click="discipline = ''">Tout</button>
        <button v-for="d in DISCIPLINES" :key="d.id" class="chip" :class="{ on: discipline === d.id }" @click="discipline = d.id">
          <DisciplineIcon :discipline="d.id" :size="14" /> {{ d.label }}
        </button>
      </div>
      <ul class="list">
        <li v-for="e in filtered" :key="e.id">
          <button class="item" :class="{ in: isIn(e.id) }" @click="pick(e)">
            <MuscleMap :primary="e.primaryMuscles" :secondary="e.secondaryMuscles" compact class="thumb" />
            <span class="txt">
              <strong>{{ e.name }}</strong>
              <span class="muted small">{{ e.primaryMuscles.join(', ') }}</span>
            </span>
            <span class="add" :aria-label="isIn(e.id) ? 'Déjà dans la séance' : 'Ajouter'">
              <Check v-if="isIn(e.id)" :size="18" /><Plus v-else :size="18" />
            </span>
          </button>
        </li>
      </ul>
      <button class="btn btn-block" @click="emit('close')">
        Terminé<template v-if="added.length"> · {{ added.length }} ajouté{{ added.length > 1 ? 's' : '' }}</template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / 0.65); display: grid; align-items: end; }
.sheet {
  background: var(--surface); border-top-left-radius: 22px; border-top-right-radius: 22px; border: 1px solid var(--border);
  height: 92vh; display: grid; grid-template-rows: auto auto auto auto 1fr auto; gap: 0.7rem; padding: 1rem 1rem calc(1rem + env(safe-area-inset-bottom));
}
@media (min-width: 720px) {
  .overlay { place-items: center; }
  .sheet { width: 640px; border-radius: 22px; height: 85vh; }
}
.filters { display: grid; grid-template-columns: 1.4fr 1fr; gap: 0.5rem; }
.search { position: relative; }
.search svg { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.5rem; }
.chips { gap: 0.35rem; overflow-x: auto; padding-bottom: 0.2rem; scrollbar-width: none; }
.chips .chip { white-space: nowrap; min-height: 34px; }
.list { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: grid; gap: 0.4rem; align-content: start; }
.item {
  width: 100%; display: flex; align-items: center; gap: 0.75rem; text-align: left; font: inherit; color: inherit;
  background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.5rem 0.75rem; cursor: pointer;
}
.item:hover { border-color: var(--accent); }
.item.in { border-color: color-mix(in srgb, var(--accent) 50%, var(--border)); }
.thumb { width: 56px; flex: none; }
.txt { flex: 1; display: grid; min-width: 0; }
.add { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--surface-2); color: var(--accent); flex: none; }
.item.in .add { background: var(--gradient); color: var(--on-accent); }
</style>
