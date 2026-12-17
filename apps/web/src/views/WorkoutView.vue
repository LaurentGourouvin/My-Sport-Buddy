<script setup lang="ts">
import DecimalInput from '../components/DecimalInput.vue';
import { ArrowLeftRight, Check, CircleCheckBig, Clock, Eye, EyeOff, Flame, History, Info, Link2, LogOut, Play, Timer, X } from '@lucide/vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '../components/BackButton.vue';
import ExerciseSwapSheet from '../components/ExerciseSwapSheet.vue';
import MuscleMap from '../components/MuscleMap.vue';
import ProgressionHint from '../components/ProgressionHint.vue';
import { estimateMinutes } from '../composables/useFollowedPrograms';
import { isEnduranceDiscipline, isStretchDiscipline } from '../services/catalog';
import { durationSeconds } from '../services/duration';
import { formatNumber } from '../i18n';
import { enterFocus, exitFocus, keepScreenOn } from '../services/focus';
import { formatClock, formatRest, today } from '../services/format';
import { unlockAudio } from '../services/sound';
import { type NextStep, restAfter, supersetSlots } from '../services/superset';
import type { ExerciseTarget, ProgramExercise, SetLog } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { type SetState, useSessionStore } from '../stores/session';
import { useTimerStore } from '../stores/timer';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const timer = useTimerStore();
const session = useSessionStore();

const now = ref(Date.now());
let clock: number | undefined;
onMounted(async () => {
  await Promise.all([training.loadCatalog(), programs.load(), training.loadProfile()]);
  clock = window.setInterval(() => (now.value = Date.now()), 1000);
  if (started.value) keepScreenOn(); // séance reprise : pas de toucher ici, donc pas de plein écran
});
onBeforeUnmount(() => {
  window.clearInterval(clock);
  exitFocus();
});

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
const setStore = () => (started.value ? session.active!.sets : preview.value);
type PlannedField = 'weightKg' | 'reps';
const PLANNED_FIELDS: PlannedField[] = ['weightKg', 'reps'];
/** Charges et reps notées à l'avance pour cette séance (gardées dans le profil), par exercice. */
const plannedValues = computed<Record<PlannedField, Record<string, (number | null)[]>>>(() => {
  const key = resolved.value?.key ?? '';
  return { weightKg: training.profile?.plannedLoads?.[key] ?? {}, reps: training.profile?.plannedReps?.[key] ?? {} };
});
const plannedValue = (field: PlannedField, exerciseId: string, si: number) => plannedValues.value[field][exerciseId]?.[si] ?? null;
/** Séries vierges, avec les charges et reps déjà notées pour cet exercice. */
const emptySets = (pe: ProgramExercise): SetState[] =>
  Array.from({ length: pe.sets }, (_, si) => ({ weightKg: plannedValue('weightKg', pe.exerciseId, si), reps: plannedValue('reps', pe.exerciseId, si), done: false }));
function sets(pe: ProgramExercise, ei: number): SetState[] {
  const store = setStore();
  store[ei] ??= emptySets(pe);
  return store[ei];
}

/**
 * Exercices remplacés pour cette séance seulement (matériel absent, machine prise…).
 * Avant le lancement, le choix est gardé ici puis repris par la séance.
 */
const previewSwaps = ref<Record<string, string>>({});
const swaps = computed<Record<string, string>>(() => (started.value ? session.active!.swaps ?? {} : previewSwaps.value));
/** La séance telle qu'elle est faite : c'est l'exercice choisi qui est affiché, suivi et enregistré. */
const exercises = computed<ProgramExercise[]>(() =>
  workout.value?.exercises.map((pe, ei) => (swaps.value[ei] ? { ...pe, exerciseId: swaps.value[ei] } : pe)) ?? [],
);
const swapping = ref<number | null>(null);
/** Doublesets / trisets : place de chaque exercice dans son groupe. */
const slots = computed(() => supersetSlots(exercises.value));
const planned = (ei: number) => training.exerciseById(workout.value?.exercises[ei]?.exerciseId ?? '');

function swap(ei: number, exerciseId: string | null) {
  const pe = workout.value!.exercises[ei];
  const store = setStore();
  if (store[ei]?.some((s) => s.done) && !window.confirm(t('alternatives.resetDone'))) return;
  const others = Object.entries(swaps.value).filter(([position]) => Number(position) !== ei);
  const next = Object.fromEntries(exerciseId ? [...others, [String(ei), exerciseId]] : others);
  if (started.value) session.active!.swaps = next;
  else previewSwaps.value = next;
  store[ei] = emptySets({ ...pe, exerciseId: exerciseId ?? pe.exerciseId }); // séries d'un autre exercice : on repart de zéro
}

const totalSets = computed(() => workout.value?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0);
const doneSets = computed(() => (started.value ? Object.values(session.active!.sets).flat().filter((s) => s.done).length : 0));
const saving = ref(false);
/** Affiché si on tente de terminer sans aucune série validée. */
const noSets = ref(false);

const disciplineOf = (pe: ProgramExercise) => training.exerciseById(pe.exerciseId)?.discipline;
const isEndurance = (pe: ProgramExercise) => isEnduranceDiscipline(disciplineOf(pe));
/** Étirement : ni charge ni progression, on coche simplement les séries. */
const isStretch = (pe: ProgramExercise) => isStretchDiscipline(disciplineOf(pe));
/** Élastique : la colonne de charge sert à noter sa résistance (kg indiqués dessus). */
const isBand = (pe: ProgramExercise) => training.exerciseById(pe.exerciseId)?.category === 'élastique';
const warmupKey = computed(() => {
  if (exercises.value.every(isStretch)) return 'workout.warmupStretch';
  return exercises.value.every(isEndurance) ? 'workout.warmupEndurance' : 'workout.warmupStrength';
});
const timed = (pe: ProgramExercise) => durationSeconds(pe.reps);
const exName = (pe?: ProgramExercise) => (pe ? training.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId : '');

function last(pe: ProgramExercise) {
  return programs.lastSets(pe.exerciseId);
}
/** Surcharge progressive : objectif série par série, calculé par l'API à partir des dernières séances. */
const targets = ref<(ExerciseTarget | null)[]>([]);
async function loadTargets() {
  try {
    targets.value = resolved.value ? await programs.targets(resolved.value.key, swaps.value) : [];
  } catch {
    targets.value = []; // pas d'objectif : la séance reste utilisable
  }
}
watch(() => [resolved.value?.key, JSON.stringify(swaps.value)], loadTargets, { immediate: true });
/** Champ vide : null au départ, '' une fois effacé (v-model.number). */
const isBlank = (v: number | string | null) => v === null || v === '';
const target = (ei: number, si: number) => targets.value[ei]?.sets[si];
/** Charge proposée en indication ; un élastique sans résistance connue n'en a pas. */
const loadPlaceholder = (ei: number, si: number) => {
  const kg = target(ei, si)?.weightKg;
  return kg ? String(kg) : '—';
};

/**
 * Élastique : en général le même pour toutes les séries. La résistance notée sur une série
 * est reprise par les suivantes pas encore faites et laissées vides (chacune reste modifiable).
 */
function carryBand(pe: ProgramExercise, ei: number, si: number) {
  if (!isBand(pe)) return;
  const all = sets(pe, ei);
  const kg = all[si].weightKg;
  if (isBlank(kg)) return;
  for (const s of all.slice(si + 1)) if (!s.done && isBlank(s.weightKg)) s.weightKg = kg;
}

/**
 * Avant le lancement (ex. depuis le calendrier, pour mercredi), les charges et reps notées sont gardées
 * dans le profil : on les retrouve en revenant, et au lancement de la séance.
 */
const plannedSaved = ref(false);
async function savePlanned() {
  if (started.value || !resolved.value) return;
  const key = resolved.value.key;
  const values = (field: PlannedField) =>
    Object.fromEntries(exercises.value.map((pe, ei) => [pe.exerciseId, sets(pe, ei).map((s) => (isBlank(s[field]) ? null : Number(s[field])))]));
  const profile = await training.loadProfile();
  await training.saveProfile({
    plannedLoads: { ...profile.plannedLoads, [key]: values('weightKg') },
    plannedReps: { ...profile.plannedReps, [key]: values('reps') },
  });
  plannedSaved.value = true;
}

/** Profil chargé après le premier affichage : les valeurs prévues complètent les séries encore vides. */
watch(plannedValues, () => {
  if (started.value) return;
  exercises.value.forEach((pe, ei) =>
    preview.value[ei]?.forEach((s, si) => {
      for (const field of PLANNED_FIELDS) if (isBlank(s[field])) s[field] = plannedValue(field, pe.exerciseId, si);
    }),
  );
});

function onLoadChange(pe: ProgramExercise, ei: number, si: number) {
  carryBand(pe, ei, si);
  void savePlanned();
}

/** Palier de charge propre à l'exercice (gardé dans le profil), puis objectifs recalculés. */
async function setIncrement(pe: ProgramExercise, kg: number) {
  const profile = await training.loadProfile();
  await training.saveProfile({ loadIncrements: { ...profile.loadIncrements, [pe.exerciseId]: kg } });
  await loadTargets();
}

function startSession() {
  if (!resolved.value || !workout.value) return;
  // Les charges notées avant le lancement (résistance des élastiques…) sont gardées.
  session.start(resolved.value.key, workout.value.name, resolved.value.programName, previewSwaps.value, preview.value);
  previewSwaps.value = {};
  preview.value = {};
  // Pendant ce toucher : son débloqué (iOS) pour les bips du repos, plein écran et écran allumé.
  unlockAudio();
  enterFocus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const nextLabel = (next: NextStep) =>
  next.kind === 'exercise'
    ? t('workout.then', { name: exName(exercises.value[next.index]) })
    : t(next.kind === 'round' ? 'superset.roundOf' : 'workout.setOf', { i: next.index, n: next.of });

/** Repos après une série ; dans un superset, seulement à la fin du tour. */
function startRestAfter(ei: number, si: number) {
  const rest = restAfter(exercises.value, ei, si);
  if (rest) timer.start(rest.seconds, nextLabel(rest.next));
}

function toggleSet(pe: ProgramExercise, ei: number, si: number) {
  if (!started.value) return;
  const s = sets(pe, ei)[si];
  s.done = !s.done;
  if (!s.done) return;
  unlockAudio();
  keepScreenOn();
  noSets.value = false;
  // Valider sans rien saisir = objectif réalisé.
  const goal = target(ei, si);
  if (goal) {
    if (isBlank(s.weightKg)) s.weightKg = goal.weightKg;
    if (isBlank(s.reps)) s.reps = goal.reps;
  }
  startRestAfter(ei, si);
}

/** Chrono d'effort : à la fin, la série est validée et le repos démarre. */
function startWork(pe: ProgramExercise, ei: number, si: number) {
  if (started.value) unlockAudio();
  else startSession();
  const seconds = timed(pe);
  if (!seconds) return;
  timer.start(seconds, t('workout.effort', { i: si + 1, n: pe.sets }), {
    mode: 'work',
    onDone: () => {
      const s = sets(pe, ei)[si];
      s.done = true;
      startRestAfter(ei, si);
    },
  });
}

async function finish() {
  if (!resolved.value || !workout.value || !session.active) return;
  const logged: SetLog[] = [];
  exercises.value.forEach((pe, ei) =>
    sets(pe, ei).forEach((s, si) => {
      // Seules les séries validées comptent : des reps notées à l'avance ne sont pas une série faite.
      if (s.done) {
        logged.push({ exerciseId: pe.exerciseId, setIndex: si, reps: Number(s.reps ?? 0), weightKg: Number(s.weightKg ?? 0), superset: slots.value[ei]?.superset });
      }
    }),
  );
  noSets.value = !logged.length;
  if (noSets.value) return;
  saving.value = true;
  try {
    const result = await programs.logWorkout({
      date: today(),
      workoutId: resolved.value.key,
      workoutName: workout.value.name,
      sets: logged,
      startedAt: session.active.startedAt,
      durationSeconds: Math.round(elapsed.value),
    });
    session.result = { ...result, programName: resolved.value.programName };
    void training.loadProfile(true); // charges prévues pour cette séance effacées par l'API
    session.cancel();
    timer.stop();
    exitFocus();
    router.push('/seance/bilan');
  } finally {
    saving.value = false;
  }
}

function abandon() {
  if (window.confirm(t('workout.confirmAbandon'))) {
    session.cancel();
    timer.stop();
    exitFocus();
  }
}

/** Quitter l'écran de séance : elle reste en cours (« Reprendre » sur l'accueil). */
function leave() {
  exitFocus();
  router.push('/');
}
</script>

<template>
  <BackButton v-if="!started" fallback="/" />
  <template v-if="workout && resolved">
    <header class="head">
      <p class="eyebrow">{{ resolved.programName }}</p>
      <h1>{{ workout.name }}</h1>
      <div class="row wrap meta muted">
        <span class="row"><Clock :size="15" /> {{ t('common.approxMin', { n: estimateMinutes(workout) }) }}</span>
        <span>{{ t('common.exercisesCount', workout.exercises.length) }} · {{ t('common.setsCount', totalSets) }}</span>
      </div>
    </header>

    <!-- Bandeau séance en cours -->
    <div v-if="started" class="live">
      <span class="dot" />
      <div class="live-info">
        <span class="eyebrow">{{ t('workout.live') }}</span>
        <span v-if="!clockHidden" class="live-clock">{{ formatClock(elapsed) }}</span>
        <span v-else class="live-hidden small muted">{{ t('workout.clockHidden') }}</span>
      </div>
      <button class="icon-btn clock-toggle" :aria-label="t(clockHidden ? 'workout.showClock' : 'workout.hideClock')" :aria-pressed="clockHidden" @click="toggleClock">
        <Eye v-if="clockHidden" :size="16" /><EyeOff v-else :size="16" />
      </button>
      <div class="live-progress">
        <span class="small muted">{{ doneSets }} / {{ totalSets }}</span>
        <div class="progress"><span :style="{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }" /></div>
      </div>
      <button class="leave" :aria-label="t('workout.leave')" :title="t('workout.leave')" @click="leave">
        <LogOut :size="16" /><span>{{ t('workout.leaveShort') }}</span>
      </button>
    </div>
    <div v-else class="start-card">
      <p v-if="otherActive" class="notice small">
        <Info :size="16" /> {{ t('workout.otherActive', { name: otherActive.workoutName }) }}
      </p>
      <p class="muted">{{ t('workout.startHint') }}</p>
      <p class="small muted">{{ t(plannedSaved ? 'workout.plannedSaved' : 'workout.plannedHint') }}</p>
      <button class="btn btn-block go" @click="startSession"><Play :size="20" /> {{ t('common.startSession') }}</button>
    </div>

    <p class="notice small warmup"><Info :size="16" />
      {{ t(warmupKey) }}
    </p>

    <div class="stack list" :class="{ locked: !started }">
      <template v-for="(pe, ei) in exercises" :key="ei">
      <p v-if="slots[ei]?.first" class="ss-head">
        <Link2 :size="16" /> <strong>{{ t(slots[ei]!.size === 3 ? 'superset.triple' : 'superset.double') }}</strong>
        <span class="muted small">{{ t('superset.howTo') }}</span>
      </p>
      <section
        class="card ex"
        :class="{ complete: started && sets(pe, ei).every((s) => s.done), ss: slots[ei], 'ss-last': slots[ei]?.last }"
      >
        <div class="ex-head">
          <MuscleMap
            :primary="training.exerciseById(pe.exerciseId)?.primaryMuscles ?? []"
            :secondary="training.exerciseById(pe.exerciseId)?.secondaryMuscles ?? []"
            compact class="thumb"
          />
          <div class="ex-title">
            <span class="num">{{ slots[ei]?.label ?? String(ei + 1).padStart(2, '0') }}</span>
            <RouterLink :to="`/exercices/${pe.exerciseId}`" class="name">{{ exName(pe) }}</RouterLink>
            <span class="muted small">{{ training.exerciseById(pe.exerciseId)?.equipment }}</span>
            <span v-if="swaps[ei]" class="swapped small"><ArrowLeftRight :size="13" /> {{ t('alternatives.replaces', { name: planned(ei)?.name }) }}</span>
          </div>
        </div>

        <div class="row wrap targets">
          <span class="chip chip-accent">{{ pe.sets > 1 ? `${pe.sets} × ` : '' }}{{ pe.reps }}</span>
          <span v-if="slots[ei] && !slots[ei]!.last" class="chip"><Link2 :size="13" /> {{ t('superset.noRest') }}</span>
          <span v-else-if="pe.restSeconds" class="chip">
            <Timer :size="13" /> {{ t(slots[ei] ? 'superset.restAfterRound' : 'workout.rest', { d: formatRest(pe.restSeconds) }) }}
          </span>
          <span v-if="pe.rir !== undefined && pe.rir !== null" class="chip" :title="t('workout.rirTitle')">RIR {{ pe.rir }}</span>
          <button
            v-if="planned(ei)?.alternatives.length" type="button" class="chip swap-btn" :class="{ on: swaps[ei] }"
            :aria-label="t('alternatives.swapAria', { name: exName(pe) })" @click="swapping = ei"
          >
            <ArrowLeftRight :size="14" /> {{ t('alternatives.swap') }}
          </button>
        </div>
        <p v-if="pe.note" class="muted small">{{ pe.note }}</p>

        <p v-if="last(pe) && !timed(pe) && !isStretch(pe)" class="history small">
          <History :size="14" /> {{ t('workout.lastTime') }}
          {{ last(pe)!.sets.map((s) => t('workout.setKg', { kg: formatNumber(s.weightKg, 2), reps: s.reps })).join(' · ') }}
        </p>
        <ProgressionHint v-if="targets[ei]" :target="targets[ei]!" @increment="setIncrement(pe, $event)" />

        <!-- Exercices chronométrés (gainage, cardio…) -->
        <div v-if="timed(pe)" class="sets">
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set timed" :class="{ done: s.done }">
            <span class="idx">{{ si + 1 }}</span>
            <button class="btn btn-sm work" :disabled="s.done" @click="startWork(pe, ei, si)">
              <Flame :size="15" /> {{ s.done ? t('workout.done') : t('workout.launch', { d: formatRest(timed(pe)!) }) }}
            </button>
            <button class="check" :disabled="!started" :aria-label="t(s.done ? 'common.cancel' : 'workout.markDone')" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>

        <div v-else-if="isEndurance(pe) || isStretch(pe)" class="sets">
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set endurance" :class="{ done: s.done }">
            <span v-if="isStretch(pe)" class="muted">{{ t('workout.stretchSet', { i: si + 1, reps: pe.reps }) }}</span>
            <span v-else class="muted">{{ pe.sets > 1 ? t('workout.block', { i: si + 1 }) : '' }}{{ pe.reps }}</span>
            <button class="check" :disabled="!started" :aria-label="t(s.done ? 'common.cancel' : 'workout.markDone')" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>

        <div v-else class="sets">
          <div class="set-head" :class="{ bw: targets[ei]?.bodyweight }"><span>{{ t('workout.set') }}</span><span v-if="!targets[ei]?.bodyweight">{{ t(isBand(pe) ? 'workout.band' : 'workout.kg') }}</span><span>{{ t('workout.reps') }}</span><span /></div>
          <div v-for="(s, si) in sets(pe, ei)" :key="si" class="set" :class="{ done: s.done, bw: targets[ei]?.bodyweight }">
            <span class="idx">{{ si + 1 }}</span>
            <!-- La charge peut se noter avant le lancement (ex. l'élastique choisi). -->
            <DecimalInput
              v-if="!targets[ei]?.bodyweight" v-model="s.weightKg" class="pre-start"
              :placeholder="loadPlaceholder(ei, si)" :aria-label="t(isBand(pe) ? 'workout.bandKg' : 'workout.loadKg')" @change="onLoadChange(pe, ei, si)"
            />
            <input
              v-model.number="s.reps" class="pre-start" type="number" inputmode="numeric" min="0"
              :placeholder="target(ei, si)?.reps.toString() ?? pe.reps" :aria-label="t('workout.repsAria')" @change="savePlanned"
            />
            <button class="check" :disabled="!started" :aria-label="t(s.done ? 'workout.undoSet' : 'workout.validateSet')" @click="toggleSet(pe, ei, si)">
              <Check :size="20" :stroke-width="3" />
            </button>
          </div>
        </div>
      </section>
      </template>
    </div>

    <div v-if="started" class="endbar">
      <p v-if="noSets" class="notice small no-sets" role="alert"><Info :size="16" /> {{ t('workout.noSets') }}</p>
      <button class="icon-btn" :aria-label="t('workout.abandon')" @click="abandon"><X :size="18" /></button>
      <button class="btn finish" :disabled="saving" @click="finish"><CircleCheckBig :size="18" /> {{ t('workout.finish') }}</button>
    </div>
  </template>
  <p v-else class="muted">{{ t('common.loading') }}</p>
  <ExerciseSwapSheet
    v-if="swapping !== null && planned(swapping)"
    :planned="planned(swapping)!" :current="exercises[swapping].exerciseId"
    @pick="swap(swapping!, $event)" @close="swapping = null"
  />
</template>

<style scoped>
.head { display: grid; gap: 0.5rem; margin-bottom: 1rem; }
.meta { gap: 1rem; font-size: 0.9rem; }
.start-card { display: grid; gap: 0.75rem; padding: 1.1rem; border-radius: var(--radius); border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
  background: radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 60%), var(--surface); }
.go { min-height: 56px; font-size: 1.15rem; }
.live {
  position: sticky; top: calc(env(safe-area-inset-top) + 0.5rem); z-index: 6; display: flex; align-items: center; gap: 0.6rem; padding: 0.7rem 0.9rem; border-radius: var(--radius);
  background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--accent);
}
.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); animation: pulse 1.4s infinite; flex: none; }
@keyframes pulse { 50% { opacity: 0.3; } }
.live-info { display: grid; min-width: 74px; }
.live-hidden { line-height: 1.6; }
.clock-toggle { width: 34px; height: 34px; flex: none; }
.leave {
  display: inline-flex; flex-direction: column; align-items: center; gap: 0.1rem; flex: none; padding: 0.25rem 0.4rem; border: 0; border-radius: 10px;
  background: none; color: var(--muted); font: inherit; font-size: 0.68rem; font-weight: 700; cursor: pointer;
}
.leave:hover { color: var(--accent-text); }
.live-clock { font-family: var(--font-display); font-size: 1.6rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.live-progress { flex: 1; min-width: 64px; display: grid; gap: 0.3rem; justify-items: end; white-space: nowrap; }
.live-progress .progress { width: 100%; }
.warmup { margin-top: 1rem; }
.list { margin-top: 1rem; }
.list.locked .set > :not(.pre-start) { opacity: 0.55; }
.ex { display: grid; gap: 0.7rem; transition: border-color 0.2s; }
.ex.complete { border-color: color-mix(in srgb, var(--accent) 60%, var(--border)); }
/* Superset : exercices reliés par un rail de la couleur du thème, sans espace entre eux. */
.ss-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; margin: 0.4rem 0 -0.4rem; color: var(--accent-text); }
.ss-head .muted { flex-basis: 100%; }
.ex.ss { border-left: 4px solid var(--accent); }
.ex.ss:not(.ss-last) { margin-bottom: -0.55rem; border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.ex.ss + .ex.ss { border-top-left-radius: 0; border-top-right-radius: 0; }
.ex-head { display: flex; gap: 0.8rem; align-items: center; }
.thumb { width: 62px; flex: none; background: var(--bg); border-radius: 12px; padding: 0.3rem; }
.ex-title { display: grid; min-width: 0; }
.swapped { margin-top: 0.15rem; color: var(--accent-text); font-weight: 600; }
.swapped svg { vertical-align: -2px; margin-right: 0.2rem; }
.swap-btn { margin-left: auto; cursor: pointer; }
.num { font-family: var(--font-display); color: var(--accent-text); font-weight: 700; font-size: 0.85rem; }
.name { color: var(--text); font-weight: 700; font-size: 1.05rem; line-height: 1.25; }
.name:hover { color: var(--accent-text); }
.targets { gap: 0.35rem; }
.history { color: var(--muted); }
.history svg { vertical-align: -2px; margin-right: 0.2rem; }
.sets { display: grid; gap: 0.4rem; max-width: 560px; }
.set-head, .set { display: grid; grid-template-columns: 2.2rem 1fr 1fr 48px; gap: 0.45rem; align-items: center; }
.set.endurance { grid-template-columns: 1fr 48px; }
.set-head.bw, .set.bw { grid-template-columns: 2.2rem 1fr 48px; }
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
  position: sticky; bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 0.5rem); z-index: 6; display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; padding: 0.6rem;
  border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--border);
}
.endbar .icon-btn { width: 50px; height: 50px; flex: none; }
.finish { flex: 1; min-height: 50px; }
.no-sets { flex-basis: 100%; margin: 0; }
@media (min-width: 1024px) { .endbar { bottom: 1rem; } }
</style>
