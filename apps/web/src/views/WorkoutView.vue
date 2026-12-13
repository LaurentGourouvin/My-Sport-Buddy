<script setup lang="ts">
import { Check, CircleCheckBig, Clock, Eye, EyeOff, Flame, History, Info, Play, Timer, TrendingUp, X } from '@lucide/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '../components/BackButton.vue';
import MuscleMap from '../components/MuscleMap.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { durationSeconds } from '../services/duration';
import { formatClock, formatRest, today } from '../services/format';
import type { ProgramExercise, SetLog } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { type SetState, useSessionStore } from '../stores/session';
import { useTimerStore } from '../stores/timer';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const router = useRouter();
const t = useTrainingStore();
const programs = useProgramsStore();
const timer = useTimerStore();
const session = useSessionStore();

const now = ref(Date.now());
let clock: number | undefined;
onMounted(async () => {
  await Promise.all([t.loadCatalog(), programs.load()]);
  clock = window.setInterval(() => (now.value = Date.now()), 1000);
});
onBeforeUnmount(() => window.clearInterval(clock));

const resolved = computed(() => programs.findWorkout(String(route.params.programId), String(route.params.workoutId)));
const workout = computed(() => resolved.value?.workout);
const started = computed(() => !!resolved.value && session.isActive(resolved.value.key));
const otherActive = computed(() => session.active && resolved.value && session.active.key !== resolved.value.key ? session.active : null);
const elapsed = computed(() => (session.active && started.value ? (now.value - Date.parse(session.active.startedAt)) / 1000 : 0));

/** Chrono global : toujours compté, affiché ou masqué selon la préférence (gardée dans le navigateur). */
const clockHidden = ref(localStorage.getItem('session.clockHidden') === '1');
function toggleClock() {
  clockHidden.value = !clockHidden.value;
  localStorage.setItem('session.clockHidden', clockHidden.value ? '1' : '0');
}

const preview = ref<Record<string, SetState[]>>({});
function sets(pe: ProgramExercise, ei: number): SetState[] {
  const store = started.value ? session.active!.sets : preview.value;
  const key = `${ei}`;
  if (!store[key]) store[key] = Array.from({ length: pe.sets }, () => ({ weightKg: null, reps: null, done: false }));
  return store[key];
}

const totalSets = computed(() => workout.value?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0);
const doneSets = computed(() => (started.value ? Object.values(session.active!.sets).flat().filter((s) => s.done).length : 0));
const saving = ref(false);

const repRange = (reps: string): [number, number] | null => {
  const m = /^(\d+)(?:-(\d+))?$/.exec(reps);
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
};
const isEndurance = (pe: ProgramExercise) => ['course', 'vélo', 'cardio'].includes(t.exerciseById(pe.exerciseId)?.discipline ?? '');
const timed = (pe: ProgramExercise) => durationSeconds(pe.reps);
const exName = (pe?: ProgramExercise) => (pe ? t.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId : '');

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

function startSession() {
  if (!resolved.value || !workout.value) return;
  session.start(resolved.value.key, workout.value.name, resolved.value.programName);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startRestAfter(pe: ProgramExercise, ei: number, si: number) {
  const lastOfExercise = si === pe.sets - 1;
  const next = lastOfExercise ? workout.value?.exercises[ei + 1] : pe;
  if (pe.restSeconds > 0 && next) {
    timer.start(pe.restSeconds, lastOfExercise ? `Puis ${exName(next)}` : `Série ${si + 2} / ${pe.sets}`);
  }
}

function toggleSet(pe: ProgramExercise, ei: number, si: number) {
  if (!started.value) return;
  const s = sets(pe, ei)[si];
  s.done = !s.done;
  if (!s.done) return;
  const sug = suggestion(pe);
  if (s.weightKg === null && sug) s.weightKg = sug.kg;
  startRestAfter(pe, ei, si);
}

/** Chrono d'effort : à la fin, la série est validée et le repos démarre. */
function startWork(pe: ProgramExercise, ei: number, si: number) {
  if (!started.value) startSession();
  const seconds = timed(pe);
  if (!seconds) return;
  timer.start(seconds, `Effort · ${si + 1} / ${pe.sets}`, {
    mode: 'work',
    onDone: () => {
      const s = sets(pe, ei)[si];
      s.done = true;
      startRestAfter(pe, ei, si);
    },
  });
}

async function finish() {
  if (!resolved.value || !workout.value || !session.active) return;
  saving.value = true;
  try {
    const logged: SetLog[] = [];
    workout.value.exercises.forEach((pe, ei) =>
      sets(pe, ei).forEach((s, si) => {
        if (s.done || s.reps) logged.push({ exerciseId: pe.exerciseId, setIndex: si, reps: Number(s.reps ?? 0), weightKg: Number(s.weightKg ?? 0) });
      }),
    );
    const result = await programs.logWorkout({
      date: today(),
      workoutId: resolved.value.key,
      workoutName: workout.value.name,
      sets: logged,
      startedAt: session.active.startedAt,
      durationSeconds: Math.round(elapsed.value),
    });
    session.result = { ...result, programName: resolved.value.programName };
    session.cancel();
    timer.stop();
    router.push('/seance/bilan');
  } finally {
    saving.value = false;
  }
}

function abandon() {
  if (window.confirm('Abandonner la séance en cours ? Rien ne sera enregistré.')) {
    session.cancel();
    timer.stop();
  }
}
</script>

<template>
  <BackButton fallback="/" />
  <template v-if="workout && resolved">
    <header class="head">
      <p class="eyebrow">{{ resolved.programName }}</p>
      <h1>{{ workout.name }}</h1>
      <div class="row wrap meta muted">
        <span class="row"><Clock :size="15" /> ~{{ estimateMinutes(workout) }} min</span>
        <span>{{ workout.exercises.length }} exercice{{ workout.exercises.length > 1 ? 's' : '' }} · {{ totalSets }} série{{ totalSets > 1 ? 's' : '' }}</span>
      </div>
    </header>

    <!-- Bandeau séance en cours -->
    <div v-if="started" class="live">
      <span class="dot" />
      <div class="live-info">
        <span class="eyebrow">Séance en cours</span>
        <span v-if="!clockHidden" class="live-clock">{{ formatClock(elapsed) }}</span>
        <span v-else class="live-hidden small muted">chrono masqué</span>
      </div>
      <button class="icon-btn clock-toggle" :aria-label="clockHidden ? 'Afficher le chrono' : 'Masquer le chrono'" :aria-pressed="clockHidden" @click="toggleClock">
        <Eye v-if="clockHidden" :size="16" /><EyeOff v-else :size="16" />
      </button>
      <div class="live-progress">
        <span class="small muted">{{ doneSets }} / {{ totalSets }}</span>
        <div class="progress"><span :style="{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }" /></div>
      </div>
    </div>
    <div v-else class="start-card">
      <p v-if="otherActive" class="notice small">
        <Info :size="16" /> Une autre séance est en cours ({{ otherActive.workoutName }}). En lancer une nouvelle la remplacera.
      </p>
      <p class="muted">Regarde le programme, puis lance la séance : le chrono démarre et tu valides tes séries une par une.</p>
      <button class="btn btn-block go" @click="startSession"><Play :size="20" /> Lancer la séance</button>
    </div>

    <p class="notice small warmup"><Info :size="16" />
      <template v-if="workout.exercises.every(isEndurance)">Échauffement : 5 à 10 min très facile (marche rapide ou footing lent) avant d'accélérer.</template>
      <template v-else>Échauffement : 5 min de cardio léger, puis 1 à 2 séries légères sur le premier exercice.</template>
    </p>

    <div class="stack list" :class="{ locked: !started }">
      <section v-for="(pe, ei) in workout.exercises" :key="ei" class="card ex" :class="{ complete: started && sets(pe, ei).every((s) => s.done) }">
        <div class="ex-head">
          <MuscleMap
            :primary="t.exerciseById(pe.exerciseId)?.primaryMuscles ?? []"
            :secondary="t.exerciseById(pe.exerciseId)?.secondaryMuscles ?? []"
            compact class="thumb"
          />
          <div class="ex-title">
            <span class="num">{{ String(ei + 1).padStart(2, '0') }}</span>
            <RouterLink :to="`/exercices/${pe.exerciseId}`" class="name">{{ exName(pe) }}</RouterLink>
            <span class="muted small">{{ t.exerciseById(pe.exerciseId)?.equipment }}</span>
          </div>
        </div>

        <div class="row wrap targets">
          <span class="chip chip-accent">{{ pe.sets > 1 ? `${pe.sets} × ` : '' }}{{ pe.reps }}</span>
          <span v-if="pe.restSeconds" class="chip"><Timer :size="13" /> repos {{ formatRest(pe.restSeconds) }}</span>
          <span v-if="pe.rir !== undefined && pe.rir !== null" class="chip" title="Répétitions gardées en réserve">RIR {{ pe.rir }}</span>
        </div>
        <p v-if="pe.note" class="muted small">{{ pe.note }}</p>

        <p v-if="last(pe) && !timed(pe)" class="history small">
          <History :size="14" /> Dernière fois :
          {{ last(pe)!.sets.map((s) => `${s.weightKg} kg × ${s.reps}`).join(' · ') }}
          <span v-if="suggestion(pe)?.up" class="up"><TrendingUp :size="14" /> tente {{ suggestion(pe)!.kg }} kg</span>
        </p>

        <!-- Exercices chronométrés (gainage, cardio…) -->
        <div v-if="timed(pe)" class="sets">
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set timed" :class="{ done: s.done }">
            <span class="idx">{{ si + 1 }}</span>
            <button class="btn btn-sm work" :disabled="s.done" @click="startWork(pe, ei, si)">
              <Flame :size="15" /> {{ s.done ? 'Fait' : `Lancer ${formatRest(timed(pe)!)}` }}
            </button>
            <button class="check" :disabled="!started" :aria-label="s.done ? 'Annuler' : 'Marquer comme fait'" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>

        <div v-else-if="isEndurance(pe)" class="sets">
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set endurance" :class="{ done: s.done }">
            <span class="muted">{{ pe.sets > 1 ? `Bloc ${si + 1} · ` : '' }}{{ pe.reps }}</span>
            <button class="check" :disabled="!started" :aria-label="s.done ? 'Annuler' : 'Marquer comme fait'" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>

        <div v-else class="sets">
          <div class="set-head"><span>Série</span><span>Kg</span><span>Reps</span><span /></div>
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set" :class="{ done: s.done }">
            <span class="idx">{{ si + 1 }}</span>
            <input v-model.number="s.weightKg" :disabled="!started" type="number" inputmode="decimal" step="0.5" :placeholder="suggestion(pe)?.kg?.toString() ?? '—'" aria-label="Charge en kg" />
            <input v-model.number="s.reps" :disabled="!started" type="number" inputmode="numeric" :placeholder="pe.reps" aria-label="Répétitions" />
            <button class="check" :disabled="!started" :aria-label="s.done ? 'Annuler la série' : 'Valider la série et lancer le repos'" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>
      </section>
    </div>

    <div v-if="started" class="endbar">
      <button class="icon-btn" aria-label="Abandonner la séance" @click="abandon"><X :size="18" /></button>
      <button class="btn finish" :disabled="saving" @click="finish"><CircleCheckBig :size="18" /> Séance terminée</button>
    </div>
  </template>
  <p v-else class="muted">Chargement…</p>
</template>

<style scoped>
.head { display: grid; gap: 0.5rem; margin-bottom: 1rem; }
.meta { gap: 1rem; font-size: 0.9rem; }
.start-card { display: grid; gap: 0.75rem; padding: 1.1rem; border-radius: var(--radius); border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
  background: radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 60%), var(--surface); }
.go { min-height: 56px; font-size: 1.15rem; }
.live {
  position: sticky; top: 0.5rem; z-index: 6; display: flex; align-items: center; gap: 0.8rem; padding: 0.7rem 0.9rem; border-radius: var(--radius);
  background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--accent);
}
.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); animation: pulse 1.4s infinite; flex: none; }
@keyframes pulse { 50% { opacity: 0.3; } }
.live-info { display: grid; min-width: 74px; }
.live-hidden { line-height: 1.6; }
.clock-toggle { width: 34px; height: 34px; flex: none; }
.live-clock { font-family: var(--font-display); font-size: 1.6rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.live-progress { flex: 1; display: grid; gap: 0.3rem; justify-items: end; }
.live-progress .progress { width: 100%; }
.warmup { margin-top: 1rem; }
.list { margin-top: 1rem; }
.list.locked .set { opacity: 0.55; }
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
.set.endurance { grid-template-columns: 1fr 48px; }
.set.timed { grid-template-columns: 2.2rem 1fr 48px; }
.set-head { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; }
.idx { display: grid; place-items: center; height: 36px; border-radius: 10px; background: var(--surface-2); font-weight: 700; }
.set input { text-align: center; font-weight: 700; }
.work { background: color-mix(in srgb, var(--work) 18%, var(--surface-2)); color: var(--text); border: 1px solid var(--work); min-height: 46px; }
.check {
  height: 46px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2); color: var(--muted); cursor: pointer;
  display: grid; place-items: center; transition: all 0.15s;
}
.check:disabled { cursor: not-allowed; }
.set.done .check { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
.set.done input, .set.done .idx { opacity: 0.65; }
.endbar {
  position: sticky; bottom: calc(var(--nav-h) + 0.5rem); z-index: 6; display: flex; gap: 0.5rem; margin-top: 1rem; padding: 0.6rem;
  border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--border);
}
.endbar .icon-btn { width: 50px; height: 50px; flex: none; }
.finish { flex: 1; min-height: 50px; }
@media (min-width: 1024px) { .endbar { bottom: 1rem; } }
</style>
