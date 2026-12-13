<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';
import type { SetLog } from '../services/types';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const t = useTrainingStore();
onMounted(() => t.loadCatalog());

const workout = computed(() => t.phases.flatMap((p) => p.workouts).find((w) => w.id === route.params.id));
const inputs = reactive<Record<string, { reps: number | null; weightKg: number | null }>>({});
const key = (exerciseId: string, i: number) => `${exerciseId}#${i}`;
const field = (exerciseId: string, i: number) => (inputs[key(exerciseId, i)] ??= { reps: null, weightKg: null });
const saved = ref(false);

async function save() {
  if (!workout.value) return;
  const sets: SetLog[] = Object.entries(inputs)
    .filter(([, v]) => v.reps != null)
    .map(([k, v]) => {
      const [exerciseId, i] = k.split('#');
      return { exerciseId, setIndex: Number(i), reps: Number(v.reps), weightKg: Number(v.weightKg ?? 0) };
    });
  await api('/workouts', {
    method: 'POST',
    body: JSON.stringify({ date: new Date().toISOString().slice(0, 10), workoutId: workout.value.id, sets }),
  });
  saved.value = true;
}
</script>

<template>
  <template v-if="workout">
    <h1>{{ workout.name }}</h1>
    <p class="muted">Échauffement : 5 min de cardio léger + 1-2 séries légères sur le premier exercice.</p>
    <div class="grid">
      <section v-for="pe in workout.exercises" :key="pe.exerciseId" class="card">
        <RouterLink :to="`/exercices/${pe.exerciseId}`" class="title">{{ t.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId }}</RouterLink>
        <p class="muted meta">
          {{ pe.sets }} × {{ pe.reps }}<template v-if="pe.restSeconds"> · repos {{ Math.round(pe.restSeconds / 60 * 10) / 10 }} min</template>
          <template v-if="pe.rir !== undefined"> · RIR {{ pe.rir }}</template>
        </p>
        <p v-if="pe.note" class="notice">{{ pe.note }}</p>
        <div v-for="i in pe.sets" :key="i" class="set">
          <span class="muted">S{{ i }}</span>
          <input v-model.number="field(pe.exerciseId, i - 1).weightKg" type="number" inputmode="decimal" placeholder="kg" aria-label="Charge (kg)" />
          <input v-model.number="field(pe.exerciseId, i - 1).reps" type="number" inputmode="numeric" placeholder="reps" aria-label="Répétitions" />
        </div>
      </section>
    </div>
    <button class="btn save" @click="save">{{ saved ? 'Séance enregistrée ✓' : 'Enregistrer la séance' }}</button>
  </template>
  <p v-else class="muted">Chargement…</p>
</template>

<style scoped>
.title { font-weight: 700; font-size: 1.05rem; color: var(--text); }
.meta { margin: 0.25rem 0 0.5rem; }
.set { display: grid; grid-template-columns: 2rem 1fr 1fr; gap: 0.5rem; align-items: center; margin-top: 0.4rem; }
.save { width: 100%; margin-top: 1rem; }
@media (min-width: 768px) { .save { width: auto; } }
</style>
