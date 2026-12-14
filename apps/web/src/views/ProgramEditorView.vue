<script setup lang="ts">
import {
  ArrowDown, ArrowUp, CircleHelp, Clock, Dumbbell, LayoutGrid, Link2, Minus, PencilRuler, Plus, Save, Timer, Trash2, Unlink2,
} from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import ExercisePicker from '../components/ExercisePicker.vue';
import MuscleMap from '../components/MuscleMap.vue';
import PageHeader from '../components/PageHeader.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { isEnduranceDiscipline, isStretchDiscipline } from '../services/catalog';
import { formatRest, uid } from '../services/format';
import { muscleList } from '../services/labels';
import { canLink, detach, supersetSlots, toggleLink } from '../services/superset';
import type { CustomProgram, Exercise, ProgramExercise, Workout } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

type Step = 'start' | 'basics' | 'build';
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();

const isEdit = !!route.params.id;
const step = ref<Step>('start');
const program = ref<CustomProgram>({ name: '', description: '', workouts: [], durationWeeks: 8 });
const DURATIONS = [4, 6, 8, 10, 12, 16];
const sessionsPerWeek = ref(3);
const current = ref(0);
const pickerOpen = ref(false);
const showHelp = ref(false);
const error = ref('');
const saving = ref(false);

const REST_STEPS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240];
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const withNewIds = (ws: Workout[]) => clone(ws).map((w) => ({ ...w, id: uid() }));

onMounted(async () => {
  await Promise.all([training.loadCatalog(), programs.load()]);
  if (isEdit) {
    const existing = programs.custom.find((p) => p.id === route.params.id);
    if (existing) program.value = clone(existing);
    step.value = 'build';
    return;
  }
  const tpl = training.templates.find((x) => x.id === route.query.modele);
  const phase = training.phases.find((p) => p.id === route.query.depuis);
  if (tpl) {
    program.value = { name: t('editor.customSuffix', { name: tpl.name }), description: tpl.summary, workouts: withNewIds(tpl.workouts), durationWeeks: tpl.durationWeeks };
    step.value = 'build';
  } else if (phase) {
    program.value = { name: t('editor.customSuffix', { name: phase.name.replace(/^Phase \d+ — /, '') }), description: phase.summary, workouts: withNewIds(phase.workouts),
      durationWeeks: (phase.endMonth - phase.startMonth + 1) * 4 };
    step.value = 'build';
  }
});

const workout = computed(() => program.value.workouts[current.value]);
const exerciseOf = (id: string) => training.exerciseById(id);
const muscles = computed(() => {
  const list = (workout.value?.exercises ?? []).map((e) => exerciseOf(e.exerciseId)).filter((e) => !!e);
  return { primary: [...new Set(list.flatMap((e) => e.primaryMuscles))], secondary: [...new Set(list.flatMap((e) => e.secondaryMuscles))] };
});
const totalSets = computed(() => workout.value?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0);

function startFromScratch() {
  error.value = '';
  if (!program.value.name.trim()) {
    error.value = t('editor.errNameContinue');
    return;
  }
  program.value.workouts = Array.from({ length: sessionsPerWeek.value }, (_, i) => ({ id: uid(), name: t('editor.sessionN', { n: i + 1 }), exercises: [] }));
  current.value = 0;
  step.value = 'build';
}
function addWorkout() {
  program.value.workouts.push({ id: uid(), name: t('editor.sessionN', { n: program.value.workouts.length + 1 }), exercises: [] });
  current.value = program.value.workouts.length - 1;
}
function removeWorkout() {
  if (!window.confirm(t('editor.confirmDelete', { name: workout.value.name }))) return;
  program.value.workouts.splice(current.value, 1);
  current.value = Math.max(0, current.value - 1);
}
/** Réglages de départ d'un exercice ajouté : étirement tenu, effort d'endurance ou série de musculation. */
const STRETCH_DEFAULTS = { sets: 2, reps: '30 s', restSeconds: 15 };
function addExercise(e: Exercise) {
  if (isStretchDiscipline(e.discipline)) {
    workout.value.exercises.push({ exerciseId: e.id, ...STRETCH_DEFAULTS });
    return;
  }
  const endurance = isEnduranceDiscipline(e.discipline);
  const isolation = !endurance && (e.category === 'poulie' || e.primaryMuscles.length === 1);
  workout.value.exercises.push({
    exerciseId: e.id,
    sets: endurance ? 1 : 3,
    reps: endurance ? '30 min' : isolation ? '10-15' : '8-12',
    restSeconds: endurance ? 0 : isolation ? 60 : 120,
    rir: endurance ? undefined : 2,
  });
}
/** Doublesets / trisets de la séance affichée. */
const slots = computed(() => supersetSlots(workout.value?.exercises ?? []));
/** Déplacer ou retirer un exercice le sort de son superset (et celui qu'il croise). */
function move(list: ProgramExercise[], i: number, delta: number) {
  const j = i + delta;
  if (j < 0 || j >= list.length) return;
  detach(list, i);
  detach(list, j);
  [list[i], list[j]] = [list[j], list[i]];
}
function remove(list: ProgramExercise[], i: number) {
  detach(list, i);
  list.splice(i, 1);
}
function stepRest(currentRest: number, dir: 1 | -1) {
  const idx = REST_STEPS.findIndex((s) => s >= currentRest);
  const base = idx === -1 ? REST_STEPS.length - 1 : idx;
  return REST_STEPS[Math.min(REST_STEPS.length - 1, Math.max(0, base + dir))];
}

/** Message d'erreur du formulaire, ou '' s'il est valide. */
function validationError(emptyIdx: number): string {
  if (!program.value.name.trim()) return t('editor.errName');
  if (!program.value.workouts.length) return t('editor.errNoSession');
  if (emptyIdx !== -1) return t('editor.errEmptySession', { name: program.value.workouts[emptyIdx].name });
  return '';
}

async function save() {
  error.value = '';
  const emptyIdx = program.value.workouts.findIndex((w) => !w.exercises.length);
  error.value = validationError(emptyIdx);
  if (error.value) {
    if (emptyIdx !== -1) current.value = emptyIdx;
    return;
  }
  saving.value = true;
  try {
    const saved = await programs.save(program.value);
    if (!training.profile?.activeCustomProgramId) await training.saveProfile({ activeCustomProgramId: saved.id! });
    router.push('/programme?onglet=mine');
  } catch (e) {
    error.value = t('common.errSave');
    console.error(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <PageHeader :eyebrow="t('editor.eyebrow')" :title="t(isEdit ? 'editor.titleEdit' : 'editor.titleCreate')" back="/programme" />

  <ol v-if="!isEdit" class="steps" :aria-label="t('editor.steps')">
    <li :class="{ on: step === 'start', done: step !== 'start' }"><span>1</span> {{ t('editor.step.start') }}</li>
    <li :class="{ on: step === 'basics', done: step === 'build' }"><span>2</span> {{ t('editor.step.basics') }}</li>
    <li :class="{ on: step === 'build' }"><span>3</span> {{ t('editor.step.build') }}</li>
  </ol>

  <!-- Étape 1 : comment commencer -->
  <section v-if="step === 'start'" class="choices">
    <RouterLink to="/programme?onglet=catalog" class="choice">
      <span class="ico"><LayoutGrid :size="26" /></span>
      <strong>{{ t('editor.fromTemplate') }}</strong>
      <span class="muted">{{ t('editor.fromTemplateHint') }}</span>
      <span class="chip chip-accent">{{ t('editor.recommended') }}</span>
    </RouterLink>
    <button class="choice" @click="step = 'basics'">
      <span class="ico"><PencilRuler :size="26" /></span>
      <strong>{{ t('editor.fromScratch') }}</strong>
      <span class="muted">{{ t('editor.fromScratchHint') }}</span>
    </button>
  </section>

  <!-- Étape 2 : infos -->
  <section v-else-if="step === 'basics'" class="card stack basics">
    <div>
      <label for="pname">{{ t('editor.nameQuestion') }}</label>
      <input id="pname" v-model="program.name" :placeholder="t('editor.namePlaceholder')" maxlength="60" @keyup.enter="startFromScratch" />
    </div>
    <div>
      <fieldset class="bare">
        <legend class="field-label">{{ t('editor.sessionsQuestion') }}</legend>
        <div class="days">
          <button v-for="n in 6" :key="n" :class="{ on: sessionsPerWeek === n }" @click="sessionsPerWeek = n">{{ n }}</button>
        </div>
      </fieldset>
      <p class="muted small hint">{{ t('editor.sessionsHint') }}</p>
    </div>
    <div>
      <label for="pweeks">{{ t('editor.weeksQuestion') }}</label>
      <select id="pweeks" v-model="program.durationWeeks">
        <option v-for="w in DURATIONS" :key="w" :value="w">{{ t('common.weeksCount', w) }}</option>
        <option :value="null">{{ t('editor.noEndDate') }}</option>
      </select>
      <p class="muted small hint">{{ t('editor.weeksHint') }}</p>
    </div>
    <p v-if="error" class="notice">{{ error }}</p>
    <div class="row between">
      <button class="btn btn-ghost" @click="step = 'start'">{{ t('common.back') }}</button>
      <button class="btn" @click="startFromScratch">{{ t('common.continue') }}</button>
    </div>
  </section>

  <!-- Étape 3 : séances -->
  <template v-else>
    <div class="namebar">
      <div>
        <label for="pname2">{{ t('editor.programName') }}</label>
        <input id="pname2" v-model="program.name" maxlength="60" />
      </div>
      <div>
        <label for="pweeks2">{{ t('editor.duration') }}</label>
        <select id="pweeks2" v-model="program.durationWeeks">
          <option v-for="w in DURATIONS" :key="w" :value="w">{{ t('common.weeksCount', w) }}</option>
          <option :value="null">{{ t('editor.noEnd') }}</option>
        </select>
      </div>
    </div>
    <p class="muted small rotation-hint">
      {{ t('editor.rotationHint') }}
    </p>

    <div class="sessions" role="tablist" :aria-label="t('editor.sessions')">
      <button
        v-for="(w, i) in program.workouts" :key="w.id" role="tab" :aria-selected="i === current"
        class="session" :class="{ on: i === current, empty: !w.exercises.length }" @click="current = i"
      >
        {{ w.name }} <span class="n">{{ w.exercises.length }}</span>
      </button>
      <button v-if="program.workouts.length < 7" class="session add" @click="addWorkout"><Plus :size="16" /> {{ t('editor.addSession') }}</button>
    </div>

    <div v-if="workout" class="builder">
      <section class="card main">
        <div class="row between wname-row">
          <input v-model="workout.name" class="wname" :aria-label="t('editor.sessionName')" maxlength="60" />
          <div class="row">
            <button class="icon-btn" :aria-label="t('editor.helpAria')" @click="showHelp = !showHelp"><CircleHelp :size="18" /></button>
            <button class="icon-btn" :aria-label="t('editor.deleteSession')" @click="removeWorkout"><Trash2 :size="16" /></button>
          </div>
        </div>

        <div v-if="showHelp" class="help">
          <p><strong>{{ t('editor.help.sets') }}</strong> : {{ t('editor.help.setsText') }}</p>
          <p><strong>{{ t('editor.help.reps') }}</strong> : {{ t('editor.help.repsText') }}</p>
          <p><strong>{{ t('editor.help.rest') }}</strong> : {{ t('editor.help.restText') }}</p>
          <p><strong>{{ t('superset.help') }}</strong> : {{ t('superset.helpText') }}</p>
        </div>

        <div v-if="!workout.exercises.length" class="empty-session">
          <Dumbbell :size="36" />
          <p><strong>{{ t('editor.empty') }}</strong><br /><span class="muted">{{ t('editor.emptyHint') }}</span></p>
          <button class="btn" @click="pickerOpen = true"><Plus :size="18" /> {{ t('editor.addExercises') }}</button>
        </div>

        <ol v-else class="exercises">
          <li
            v-for="(pe, ei) in workout.exercises" :key="`${pe.exerciseId}-${ei}`"
            class="ex" :class="{ ss: slots[ei], 'ss-last': slots[ei]?.last }"
          >
            <div class="ex-head">
              <span class="num" :class="{ wide: slots[ei] }">{{ slots[ei]?.label ?? ei + 1 }}</span>
              <div class="ex-name">
                <strong>{{ exerciseOf(pe.exerciseId)?.name ?? pe.exerciseId }}</strong>
                <span class="muted small">{{ muscleList(exerciseOf(pe.exerciseId)?.primaryMuscles ?? []) }}</span>
              </div>
              <div class="row ex-actions">
                <button class="icon-btn" :aria-label="t('editor.moveUp')" :disabled="ei === 0" @click="move(workout.exercises, ei, -1)"><ArrowUp :size="15" /></button>
                <button class="icon-btn" :aria-label="t('editor.moveDown')" :disabled="ei === workout.exercises.length - 1" @click="move(workout.exercises, ei, 1)"><ArrowDown :size="15" /></button>
                <button class="icon-btn" :aria-label="t('editor.remove')" @click="remove(workout.exercises, ei)"><Trash2 :size="15" /></button>
              </div>
            </div>
            <div class="params">
              <div class="param">
                <fieldset class="bare">
                  <legend class="field-label">{{ t('editor.help.sets') }}</legend>
                  <div class="stepper">
                    <button :aria-label="t('editor.fewerSets')" @click="pe.sets = Math.max(1, pe.sets - 1)"><Minus :size="14" /></button>
                    <span>{{ pe.sets }}</span>
                    <button :aria-label="t('editor.moreSets')" @click="pe.sets = Math.min(10, pe.sets + 1)"><Plus :size="14" /></button>
                  </div>
                </fieldset>
              </div>
              <div class="param">
                <label :for="`reps-${ei}`">{{ t('editor.repsDuration') }}</label>
                <input :id="`reps-${ei}`" v-model="pe.reps" maxlength="20" class="reps" />
              </div>
              <div class="param">
                <p v-if="slots[ei] && !slots[ei]!.last" class="chained small"><Link2 :size="14" /> {{ t('superset.noRest') }}</p>
                <fieldset v-else class="bare">
                  <legend class="field-label"><Timer :size="12" /> {{ t(slots[ei] ? 'superset.restAfterRoundShort' : 'editor.help.rest') }}</legend>
                  <div class="stepper">
                    <button :aria-label="t('editor.lessRest')" @click="pe.restSeconds = stepRest(pe.restSeconds, -1)"><Minus :size="14" /></button>
                    <span>{{ pe.restSeconds ? formatRest(pe.restSeconds) : t('editor.noRest') }}</span>
                    <button :aria-label="t('editor.moreRest')" @click="pe.restSeconds = stepRest(pe.restSeconds, 1)"><Plus :size="14" /></button>
                  </div>
                </fieldset>
              </div>
            </div>
            <button
              v-if="ei < workout.exercises.length - 1" type="button" class="link-btn" :class="{ on: pe.supersetNext }"
              :disabled="!canLink(workout.exercises, ei)" :aria-pressed="!!pe.supersetNext"
              :title="canLink(workout.exercises, ei) ? undefined : t('superset.max')" @click="toggleLink(workout.exercises, ei)"
            >
              <template v-if="pe.supersetNext"><Unlink2 :size="15" /> {{ t('superset.unlink') }}</template>
              <template v-else><Link2 :size="15" /> {{ t('superset.link') }}</template>
            </button>
          </li>
        </ol>
        <button v-if="workout.exercises.length" class="btn btn-ghost btn-block" @click="pickerOpen = true"><Plus :size="18" /> {{ t('editor.addExercises') }}</button>
      </section>

      <aside class="card summary">
        <p class="eyebrow">{{ t('editor.summary') }}</p>
        <MuscleMap :primary="muscles.primary" :secondary="muscles.secondary" />
        <div class="row wrap facts">
          <span class="chip"><Dumbbell :size="14" /> {{ t('common.exosShort', workout.exercises.length) }} · {{ t('common.setsCount', totalSets) }}</span>
          <span class="chip"><Clock :size="14" /> {{ t('common.approxMin', { n: estimateMinutes(workout) }) }}</span>
        </div>
      </aside>
    </div>

    <p v-if="error" class="notice err">{{ error }}</p>
    <div class="savebar">
      <RouterLink to="/programme" class="btn btn-ghost">{{ t('common.cancel') }}</RouterLink>
      <button class="btn" :disabled="saving" @click="save"><Save :size="18" /> {{ t('common.save') }}</button>
    </div>

    <ExercisePicker
      v-if="pickerOpen && workout" :exercises="training.exercises" :target="workout.name"
      :already-in="workout.exercises.map((e) => e.exerciseId)" @pick="addExercise" @close="pickerOpen = false"
    />
  </template>
</template>

<style scoped>
.steps { list-style: none; padding: 0; margin: 0 0 1.25rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.4rem; }
.steps li { display: flex; align-items: center; gap: 0.45rem; font-size: 0.85rem; font-weight: 600; color: var(--muted); padding-top: 0.5rem; border-top: 3px solid var(--surface-2); }
.steps span { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--surface-2); font-size: 0.75rem; }
.steps .on, .steps .done { color: var(--text); border-color: var(--accent); }
.steps .on span, .steps .done span { background: var(--accent); color: var(--on-accent); }

.choices { display: grid; gap: 0.75rem; }
@media (min-width: 720px) { .choices { grid-template-columns: 1fr 1fr; } }
.choice {
  display: grid; gap: 0.5rem; justify-items: start; text-align: left; padding: 1.4rem; border-radius: var(--radius); cursor: pointer;
  background: var(--surface); border: 1px solid var(--border); color: var(--text); font: inherit;
}
.choice:hover { border-color: var(--accent); }
.choice strong { font-family: var(--font-display); text-transform: uppercase; font-size: 1.25rem; }
.ico { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 14px; background: var(--gradient); color: var(--on-accent); }

.basics { max-width: 560px; }
.days { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.4rem; }
.days button { height: 52px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-family: var(--font-display); font-size: 1.3rem; cursor: pointer; }
.days button.on { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
.hint { margin-top: 0.5rem; }

.namebar { margin-bottom: 0.5rem; max-width: 640px; display: grid; grid-template-columns: 1fr 150px; gap: 0.6rem; }
.rotation-hint { margin: 0 0 0.9rem; max-width: 640px; }
.sessions { display: flex; gap: 0.4rem; overflow-x: auto; padding-bottom: 0.4rem; margin-bottom: 0.75rem; scrollbar-width: none; }
.session {
  display: inline-flex; align-items: center; gap: 0.4rem; white-space: nowrap; min-height: 42px; padding: 0 0.9rem; border-radius: 12px; cursor: pointer;
  background: var(--surface); border: 1px solid var(--border); color: var(--muted); font: inherit; font-weight: 600;
}
.session.on { background: color-mix(in srgb, var(--accent) 14%, var(--surface)); border-color: var(--accent); color: var(--text); }
.session .n { font-size: 0.75rem; background: var(--bg); border-radius: 999px; padding: 0 0.45rem; }
.session.empty .n { color: #f87171; }
.session.add { border-style: dashed; color: var(--accent-text); }

.builder { display: grid; gap: 0.9rem; }
@media (min-width: 1024px) { .builder { grid-template-columns: 1fr 280px; align-items: start; } .summary { position: sticky; top: 1.5rem; } }
.main { display: grid; gap: 0.9rem; }
.wname { font-family: var(--font-display); font-size: 1.25rem; text-transform: uppercase; font-weight: 600; background: transparent; border-color: var(--border); }
.wname-row { gap: 0.5rem; }
.help { display: grid; gap: 0.4rem; padding: 0.8rem; border-radius: 12px; background: color-mix(in srgb, var(--accent) 8%, var(--bg)); font-size: 0.88rem; }
.empty-session { display: grid; justify-items: center; text-align: center; gap: 0.75rem; padding: 2rem 1rem; border: 2px dashed var(--border); border-radius: var(--radius); }
.empty-session svg { color: var(--accent-text); }
.exercises { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.ex { background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.75rem; display: grid; gap: 0.7rem; }
.ex-head { display: flex; align-items: center; gap: 0.6rem; }
.num { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--gradient); color: var(--on-accent); font-family: var(--font-display); font-weight: 700; flex: none; }
.ex-name { flex: 1; display: grid; min-width: 0; }
.num.wide { width: auto; min-width: 28px; padding: 0 0.35rem; }
.chained { display: flex; align-items: center; gap: 0.3rem; min-height: 42px; margin: auto 0 0; color: var(--accent-text); font-weight: 600; }
.link-btn {
  justify-self: center; display: inline-flex; align-items: center; gap: 0.35rem; min-height: 34px; padding: 0 0.8rem; border-radius: 999px; cursor: pointer;
  border: 1px dashed var(--border); background: var(--surface); color: var(--muted); font: inherit; font-size: 0.82rem; font-weight: 600;
}
.link-btn.on { border-style: solid; border-color: var(--accent); color: var(--accent-text); }
.link-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.ex.ss { border-left: 4px solid var(--accent); }
.ex-actions { gap: 0.3rem; }
.ex-actions .icon-btn { width: 32px; height: 32px; }
.ex-actions .icon-btn:disabled { opacity: 0.35; cursor: default; }
.params { display: grid; grid-template-columns: 0.9fr 1fr 1.2fr; gap: 0.45rem; }
.param label, .param .field-label { display: flex; align-items: center; gap: 0.2rem; font-size: 0.72rem; }
.stepper { display: flex; align-items: center; justify-content: space-between; height: 42px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.stepper button { width: 30px; height: 100%; border: 0; background: transparent; color: var(--accent-text); cursor: pointer; display: grid; place-items: center; }
.stepper span { font-weight: 700; font-size: 0.85rem; white-space: nowrap; }
.reps { min-height: 42px; text-align: center; font-weight: 700; padding: 0 0.3rem; }
.summary { display: grid; gap: 0.8rem; }
.facts { gap: 0.35rem; }
.err { margin: 1rem 0; }
.savebar {
  position: sticky; bottom: calc(var(--nav-h) + 0.5rem); z-index: 5; display: grid; grid-template-columns: 1fr 2fr; gap: 0.5rem; margin-top: 1rem;
  padding: 0.6rem; border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--border);
}
@media (min-width: 1024px) { .savebar { bottom: 1rem; } }
</style>
