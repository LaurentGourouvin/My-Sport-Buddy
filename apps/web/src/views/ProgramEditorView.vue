<script setup lang="ts">
import { ArrowDown, ArrowUp, Minus, Plus, Save, Timer, Trash2 } from '@lucide/vue';
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ExercisePicker from '../components/ExercisePicker.vue';
import MuscleMap from '../components/MuscleMap.vue';
import PageHeader from '../components/PageHeader.vue';
import { formatRest, uid } from '../services/format';
import type { CustomProgram, Exercise, Workout } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const router = useRouter();
const t = useTrainingStore();
const programs = useProgramsStore();

const program = ref<CustomProgram>({ name: '', description: '', workouts: [] });
const pickerFor = ref<Workout | null>(null);
const error = ref('');
const saving = ref(false);
const isEdit = !!route.params.id;

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const REST_STEPS = [30, 45, 60, 75, 90, 120, 150, 180, 240];

onMounted(async () => {
  await Promise.all([t.loadCatalog(), programs.load()]);
  if (isEdit) {
    const existing = programs.custom.find((p) => p.id === route.params.id);
    if (existing) program.value = clone({ ...existing });
  } else if (route.query.depuis) {
    const phase = t.phases.find((p) => p.id === route.query.depuis);
    if (phase) {
      program.value = {
        name: `${phase.name.replace(/^Phase \d+ — /, '')} (perso)`,
        description: phase.summary,
        workouts: clone(phase.workouts.map((w) => ({ ...w, id: uid() }))),
      };
    }
  }
  if (!program.value.workouts.length) addWorkout();
});

function addWorkout() {
  program.value.workouts.push({ id: uid(), name: `Séance ${String.fromCharCode(65 + program.value.workouts.length)}`, exercises: [] });
}
function addExercise(workout: Workout, e: Exercise) {
  const isolation = e.category === 'poulie' || e.primaryMuscles.length === 1;
  workout.exercises.push({
    exerciseId: e.id,
    sets: 3,
    reps: e.category === 'cardio' ? '20 min' : isolation ? '10-15' : '8-12',
    restSeconds: e.category === 'cardio' ? 0 : isolation ? 60 : 120,
    rir: e.category === 'cardio' ? undefined : 2,
  });
  pickerFor.value = null;
}
function move<T>(list: T[], i: number, delta: number) {
  const j = i + delta;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
}
function stepRest(current: number, dir: 1 | -1) {
  const idx = REST_STEPS.findIndex((s) => s >= current);
  const base = idx === -1 ? REST_STEPS.length - 1 : idx;
  return REST_STEPS[Math.min(REST_STEPS.length - 1, Math.max(0, base + dir))];
}

async function save() {
  error.value = '';
  if (!program.value.name.trim()) return (error.value = 'Donne un nom à ton programme.');
  const empty = program.value.workouts.find((w) => !w.exercises.length);
  if (empty) return (error.value = `La séance « ${empty.name} » n'a aucun exercice.`);
  saving.value = true;
  try {
    const saved = await programs.save(program.value);
    if (!t.profile?.activeCustomProgramId) await t.saveProfile({ activeCustomProgramId: saved.id! });
    router.push('/programme');
  } catch (e) {
    error.value = 'Enregistrement impossible. Vérifie les champs.';
    console.error(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <PageHeader eyebrow="Programme perso" :title="isEdit ? 'Modifier' : 'Nouveau programme'" />

  <section class="card stack">
    <div><label for="pname">Nom</label><input id="pname" v-model="program.name" placeholder="Ex. Haut / Bas 4 jours" maxlength="60" /></div>
    <div><label for="pdesc">Description (optionnel)</label><textarea id="pdesc" v-model="program.description" maxlength="500" /></div>
  </section>

  <section v-for="(w, wi) in program.workouts" :key="w.id" class="card workout">
    <header class="row between">
      <input v-model="w.name" class="wname" aria-label="Nom de la séance" maxlength="60" />
      <div class="row">
        <button class="icon-btn" aria-label="Monter la séance" @click="move(program.workouts, wi, -1)"><ArrowUp :size="16" /></button>
        <button class="icon-btn" aria-label="Descendre la séance" @click="move(program.workouts, wi, 1)"><ArrowDown :size="16" /></button>
        <button class="icon-btn" aria-label="Supprimer la séance" @click="program.workouts.splice(wi, 1)"><Trash2 :size="16" /></button>
      </div>
    </header>

    <ol class="exercises">
      <li v-for="(pe, ei) in w.exercises" :key="`${pe.exerciseId}-${ei}`" class="ex">
        <div class="ex-head">
          <MuscleMap
            :primary="t.exerciseById(pe.exerciseId)?.primaryMuscles ?? []"
            :secondary="t.exerciseById(pe.exerciseId)?.secondaryMuscles ?? []"
            compact class="thumb"
          />
          <div class="ex-name">
            <strong>{{ t.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId }}</strong>
            <span class="muted small">{{ t.exerciseById(pe.exerciseId)?.equipment }}</span>
          </div>
          <div class="row ex-actions">
            <button class="icon-btn" aria-label="Monter" @click="move(w.exercises, ei, -1)"><ArrowUp :size="15" /></button>
            <button class="icon-btn" aria-label="Descendre" @click="move(w.exercises, ei, 1)"><ArrowDown :size="15" /></button>
            <button class="icon-btn" aria-label="Retirer" @click="w.exercises.splice(ei, 1)"><Trash2 :size="15" /></button>
          </div>
        </div>
        <div class="params">
          <div class="param">
            <label>Séries</label>
            <div class="stepper">
              <button aria-label="Moins de séries" @click="pe.sets = Math.max(1, pe.sets - 1)"><Minus :size="14" /></button>
              <span>{{ pe.sets }}</span>
              <button aria-label="Plus de séries" @click="pe.sets = Math.min(10, pe.sets + 1)"><Plus :size="14" /></button>
            </div>
          </div>
          <div class="param">
            <label :for="`reps-${wi}-${ei}`">Reps</label>
            <input :id="`reps-${wi}-${ei}`" v-model="pe.reps" maxlength="20" class="reps" />
          </div>
          <div class="param">
            <label><Timer :size="12" /> Repos</label>
            <div class="stepper">
              <button aria-label="Moins de repos" @click="pe.restSeconds = stepRest(pe.restSeconds, -1)"><Minus :size="14" /></button>
              <span>{{ formatRest(pe.restSeconds) }}</span>
              <button aria-label="Plus de repos" @click="pe.restSeconds = stepRest(pe.restSeconds, 1)"><Plus :size="14" /></button>
            </div>
          </div>
        </div>
      </li>
    </ol>
    <button class="btn btn-ghost btn-block" @click="pickerFor = w"><Plus :size="18" /> Ajouter un exercice</button>
  </section>

  <button v-if="program.workouts.length < 7" class="btn btn-ghost btn-block add-w" @click="addWorkout"><Plus :size="18" /> Ajouter une séance</button>

  <p v-if="error" class="notice err">{{ error }}</p>
  <div class="savebar">
    <RouterLink to="/programme" class="btn btn-ghost">Annuler</RouterLink>
    <button class="btn" :disabled="saving" @click="save"><Save :size="18" /> Enregistrer</button>
  </div>

  <ExercisePicker v-if="pickerFor" :exercises="t.exercises" @pick="(e) => addExercise(pickerFor!, e)" @close="pickerFor = null" />
</template>

<style scoped>
.card { margin-bottom: 0.9rem; }
.workout { display: grid; gap: 0.9rem; }
.wname { font-family: var(--font-display); font-size: 1.2rem; text-transform: uppercase; font-weight: 600; background: transparent; border-color: transparent; padding-left: 0.3rem; }
.wname:hover { border-color: var(--border); }
.exercises { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.ex { background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.75rem; display: grid; gap: 0.75rem; }
.ex-head { display: flex; align-items: center; gap: 0.7rem; }
.thumb { width: 44px; flex: none; }
.ex-name { flex: 1; display: grid; min-width: 0; }
.ex-actions { gap: 0.3rem; }
.ex-actions .icon-btn { width: 32px; height: 32px; }
.params { display: grid; grid-template-columns: 1fr 1fr 1.3fr; gap: 0.5rem; }
.param label { display: flex; align-items: center; gap: 0.2rem; }
.stepper { display: flex; align-items: center; justify-content: space-between; height: 42px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.stepper button { width: 34px; height: 100%; border: 0; background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
.stepper span { font-weight: 700; font-size: 0.9rem; white-space: nowrap; }
.reps { min-height: 42px; text-align: center; font-weight: 700; }
.add-w { margin-bottom: 1rem; }
.err { margin-bottom: 1rem; }
.savebar {
  position: sticky; bottom: calc(var(--nav-h) + 0.5rem); z-index: 5; display: grid; grid-template-columns: 1fr 2fr; gap: 0.5rem;
  padding: 0.6rem; border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--border);
}
@media (min-width: 1024px) { .savebar { bottom: 1rem; } }
</style>
