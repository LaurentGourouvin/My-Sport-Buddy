<script setup lang="ts">
import { Check, CircleCheckBig, Clock, History, Info, Timer, TrendingUp } from '@lucide/vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import MuscleMap from '../components/MuscleMap.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { formatRest, today } from '../services/format';
import type { ProgramExercise, SetLog } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTimerStore } from '../stores/timer';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const t = useTrainingStore();
const programs = useProgramsStore();
const timer = useTimerStore();

onMounted(() => Promise.all([t.loadCatalog(), programs.load()]));

const resolved = computed(() => programs.findWorkout(String(route.params.programId), String(route.params.workoutId)));
const workout = computed(() => resolved.value?.workout);

interface SetState { weightKg: number | null; reps: number | null; done: boolean }
const state = reactive<Record<string, SetState[]>>({});
const sets = (pe: ProgramExercise, ei: number) =>
  (state[`${ei}`] ??= Array.from({ length: pe.sets }, () => ({ weightKg: null, reps: null, done: false })));

const totalSets = computed(() => workout.value?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0);
const doneSets = computed(() => Object.values(state).flat().filter((s) => s.done).length);
const saved = ref(false);

const repRange = (reps: string): [number, number] | null => {
  const m = reps.match(/^(\d+)(?:-(\d+))?$/);
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
};

const isEndurance = (pe: ProgramExercise) =>
  ['course', 'vélo', 'cardio'].includes(t.exerciseById(pe.exerciseId)?.discipline ?? '');

function last(pe: ProgramExercise) {
  return programs.lastSets(pe.exerciseId);
}
/** Double progression : toutes les séries au plafond de la fourchette → +2,5 kg. */
function suggestion(pe: ProgramExercise) {
  const l = last(pe);
  const range = repRange(pe.reps);
  if (!l || !range || !l.sets.some((s) => s.weightKg > 0)) return null;
  const top = Math.max(...l.sets.map((s) => s.weightKg));
  return l.sets.every((s) => s.reps >= range[1]) ? { kg: top + 2.5, up: true } : { kg: top, up: false };
}

function toggleSet(pe: ProgramExercise, ei: number, si: number) {
  const s = sets(pe, ei)[si];
  s.done = !s.done;
  if (!s.done) return;
  const sug = suggestion(pe);
  if (s.weightKg === null && sug) s.weightKg = sug.kg;
  const lastOfExercise = si === pe.sets - 1;
  const next = lastOfExercise ? workout.value?.exercises[ei + 1] : pe;
  if (pe.restSeconds > 0 && next) {
    const nextName = t.exerciseById(next.exerciseId)?.name ?? '';
    timer.start(pe.restSeconds, lastOfExercise ? `Puis ${nextName}` : `Série ${si + 2} / ${pe.sets}`);
  }
}

async function finish() {
  if (!resolved.value) return;
  const logged: SetLog[] = [];
  workout.value!.exercises.forEach((pe, ei) =>
    sets(pe, ei).forEach((s, si) => {
      if (s.done || s.reps) logged.push({ exerciseId: pe.exerciseId, setIndex: si, reps: Number(s.reps ?? 0), weightKg: Number(s.weightKg ?? 0) });
    }),
  );
  await programs.logWorkout({ date: today(), workoutId: resolved.value.key, sets: logged });
  timer.stop();
  saved.value = true;
}
</script>

<template>
  <template v-if="workout && resolved">
    <header class="head">
      <p class="eyebrow">{{ resolved.programName }}</p>
      <h1>{{ workout.name }}</h1>
      <div class="row wrap meta muted">
        <span class="row"><Clock :size="15" /> ~{{ estimateMinutes(workout) }} min</span>
        <span>{{ doneSets }} / {{ totalSets }} {{ workout.exercises.every(isEndurance) ? 'blocs' : 'séries' }}</span>
      </div>
      <div class="progress"><span :style="{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }" /></div>
    </header>

    <p class="notice small"><Info :size="16" />
      <template v-if="workout.exercises.every(isEndurance)">Échauffement : 5 à 10 min très facile (marche rapide ou footing lent) avant d'accélérer.</template>
      <template v-else>Échauffement : 5 min de cardio léger, puis 1 à 2 séries légères sur le premier exercice.</template>
    </p>

    <div class="stack list">
      <section v-for="(pe, ei) in workout.exercises" :key="ei" class="card ex" :class="{ complete: sets(pe, ei).every((s) => s.done) }">
        <div class="ex-head">
          <MuscleMap
            :primary="t.exerciseById(pe.exerciseId)?.primaryMuscles ?? []"
            :secondary="t.exerciseById(pe.exerciseId)?.secondaryMuscles ?? []"
            compact class="thumb"
          />
          <div class="ex-title">
            <span class="num">{{ String(ei + 1).padStart(2, '0') }}</span>
            <RouterLink :to="`/exercices/${pe.exerciseId}`" class="name">{{ t.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId }}</RouterLink>
            <span class="muted small">{{ t.exerciseById(pe.exerciseId)?.equipment }}</span>
          </div>
        </div>

        <div class="row wrap targets">
          <span class="chip chip-accent">{{ pe.sets > 1 ? `${pe.sets} × ` : '' }}{{ pe.reps }}</span>
          <span v-if="pe.restSeconds" class="chip"><Timer :size="13" /> {{ formatRest(pe.restSeconds) }}</span>
          <span v-if="pe.rir !== undefined && pe.rir !== null" class="chip" title="Répétitions gardées en réserve">RIR {{ pe.rir }}</span>
        </div>
        <p v-if="pe.note" class="muted small">{{ pe.note }}</p>

        <p v-if="last(pe)" class="history small">
          <History :size="14" /> Dernière fois :
          {{ last(pe)!.sets.map((s) => `${s.weightKg} kg × ${s.reps}`).join(' · ') }}
          <span v-if="suggestion(pe)?.up" class="up"><TrendingUp :size="14" /> tente {{ suggestion(pe)!.kg }} kg</span>
        </p>

        <div v-if="isEndurance(pe)" class="sets">
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set endurance" :class="{ done: s.done }">
            <span class="muted">{{ pe.sets > 1 ? `Bloc ${si + 1} · ` : '' }}{{ pe.reps }}</span>
            <button class="check" :aria-label="s.done ? 'Annuler' : 'Marquer comme fait'" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>
        <div v-else class="sets">
          <div class="set-head"><span>Série</span><span>Kg</span><span>Reps</span><span /></div>
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set" :class="{ done: s.done }">
            <span class="idx">{{ si + 1 }}</span>
            <input v-model.number="s.weightKg" type="number" inputmode="decimal" step="0.5" :placeholder="suggestion(pe)?.kg?.toString() ?? '—'" aria-label="Charge en kg" />
            <input v-model.number="s.reps" type="number" inputmode="numeric" :placeholder="pe.reps" aria-label="Répétitions" />
            <button class="check" :aria-label="s.done ? 'Annuler la série' : 'Valider la série et lancer le repos'" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>
        <button v-if="pe.restSeconds" class="btn btn-ghost btn-sm rest" @click="timer.start(pe.restSeconds)">
          <Timer :size="15" /> Lancer {{ formatRest(pe.restSeconds) }} de repos
        </button>
      </section>
    </div>

    <div v-if="saved" class="card done-card">
      <CircleCheckBig :size="40" />
      <h2>Séance enregistrée</h2>
      <p class="muted">Bien joué. Pense à tes protéines dans les heures qui viennent.</p>
      <RouterLink to="/" class="btn">Retour à l'accueil</RouterLink>
    </div>
    <button v-else class="btn btn-block finish" @click="finish"><CircleCheckBig :size="18" /> Terminer la séance</button>
  </template>
  <p v-else class="muted">Chargement…</p>
</template>

<style scoped>
.head { display: grid; gap: 0.5rem; margin-bottom: 1rem; }
.meta { gap: 1rem; font-size: 0.9rem; }
.list { margin-top: 1rem; }
.ex { display: grid; gap: 0.7rem; transition: border-color 0.2s; }
.ex.complete { border-color: color-mix(in srgb, var(--accent) 60%, var(--border)); }
.ex-head { display: flex; gap: 0.8rem; align-items: center; }
.thumb { width: 62px; flex: none; background: var(--bg); border-radius: 12px; padding: 0.3rem; }
.ex-title { display: grid; min-width: 0; }
.num { font-family: var(--font-display); color: var(--accent); font-weight: 700; font-size: 0.85rem; }
.name { color: var(--text); font-weight: 700; font-size: 1.05rem; line-height: 1.25; }
.name:hover { color: var(--accent); }
.targets { gap: 0.35rem; }
.history { color: var(--muted); }
.history svg { vertical-align: -2px; margin-right: 0.2rem; }
.up { margin-left: 0.4rem; display: inline-flex; align-items: center; gap: 0.2rem; color: var(--accent); font-weight: 700; }
.sets { display: grid; gap: 0.4rem; max-width: 560px; }
.set-head, .set { display: grid; grid-template-columns: 2.2rem 1fr 1fr 48px; gap: 0.45rem; align-items: center; }
.set-head { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; }
.idx { display: grid; place-items: center; height: 36px; border-radius: 10px; background: var(--surface-2); font-weight: 700; }
.set input { text-align: center; font-weight: 700; }
.check {
  height: 46px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2); color: var(--muted); cursor: pointer;
  display: grid; place-items: center; transition: all 0.15s;
}
.set.done .check { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
.set.done input, .set.done .idx { opacity: 0.65; }
.rest { justify-self: start; }
.set.endurance { grid-template-columns: 1fr 48px; }
.finish { margin-top: 1.25rem; }
.done-card { margin-top: 1.25rem; display: grid; justify-items: center; text-align: center; gap: 0.6rem; border-color: var(--accent); }
.done-card svg { color: var(--accent); }
@media (min-width: 720px) { .finish { width: auto; justify-self: end; float: right; } }
</style>
