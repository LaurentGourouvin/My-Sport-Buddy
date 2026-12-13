<script setup lang="ts">
import {
  ArrowDown, ArrowUp, CircleHelp, Clock, Dumbbell, LayoutGrid, Minus, PencilRuler, Plus, Save, Timer, Trash2,
} from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ExercisePicker from '../components/ExercisePicker.vue';
import MuscleMap from '../components/MuscleMap.vue';
import PageHeader from '../components/PageHeader.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { formatRest, uid } from '../services/format';
import type { CustomProgram, Exercise, Workout } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

type Step = 'start' | 'basics' | 'build';
const route = useRoute();
const router = useRouter();
const t = useTrainingStore();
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
  await Promise.all([t.loadCatalog(), programs.load()]);
  if (isEdit) {
    const existing = programs.custom.find((p) => p.id === route.params.id);
    if (existing) program.value = clone(existing);
    step.value = 'build';
    return;
  }
  const tpl = t.templates.find((x) => x.id === route.query.modele);
  const phase = t.phases.find((p) => p.id === route.query.depuis);
  if (tpl) {
    program.value = { name: `${tpl.name} (perso)`, description: tpl.summary, workouts: withNewIds(tpl.workouts), durationWeeks: tpl.durationWeeks };
    step.value = 'build';
  } else if (phase) {
    program.value = { name: `${phase.name.replace(/^Phase \d+ — /, '')} (perso)`, description: phase.summary, workouts: withNewIds(phase.workouts),
      durationWeeks: (phase.endMonth - phase.startMonth + 1) * 4 };
    step.value = 'build';
  }
});

const workout = computed(() => program.value.workouts[current.value]);
const exerciseOf = (id: string) => t.exerciseById(id);
const muscles = computed(() => {
  const list = (workout.value?.exercises ?? []).map((e) => exerciseOf(e.exerciseId)).filter((e) => !!e);
  return { primary: [...new Set(list.flatMap((e) => e.primaryMuscles))], secondary: [...new Set(list.flatMap((e) => e.secondaryMuscles))] };
});
const totalSets = computed(() => workout.value?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0);

function startFromScratch() {
  error.value = '';
  if (!program.value.name.trim()) {
    error.value = 'Donne un nom à ton programme pour continuer.';
    return;
  }
  program.value.workouts = Array.from({ length: sessionsPerWeek.value }, (_, i) => ({ id: uid(), name: `Séance ${i + 1}`, exercises: [] }));
  current.value = 0;
  step.value = 'build';
}
function addWorkout() {
  program.value.workouts.push({ id: uid(), name: `Séance ${program.value.workouts.length + 1}`, exercises: [] });
  current.value = program.value.workouts.length - 1;
}
function removeWorkout() {
  if (!window.confirm(`Supprimer « ${workout.value.name} » ?`)) return;
  program.value.workouts.splice(current.value, 1);
  current.value = Math.max(0, current.value - 1);
}
function addExercise(e: Exercise) {
  const endurance = ['course', 'vélo', 'cardio'].includes(e.discipline);
  const isolation = !endurance && (e.category === 'poulie' || e.primaryMuscles.length === 1);
  workout.value.exercises.push({
    exerciseId: e.id,
    sets: endurance ? 1 : 3,
    reps: endurance ? '30 min' : isolation ? '10-15' : '8-12',
    restSeconds: endurance ? 0 : isolation ? 60 : 120,
    rir: endurance ? undefined : 2,
  });
}
function move<T>(list: T[], i: number, delta: number) {
  const j = i + delta;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
}
function stepRest(currentRest: number, dir: 1 | -1) {
  const idx = REST_STEPS.findIndex((s) => s >= currentRest);
  const base = idx === -1 ? REST_STEPS.length - 1 : idx;
  return REST_STEPS[Math.min(REST_STEPS.length - 1, Math.max(0, base + dir))];
}

async function save() {
  error.value = '';
  if (!program.value.name.trim()) return (error.value = 'Donne un nom à ton programme.');
  if (!program.value.workouts.length) return (error.value = 'Ajoute au moins une séance.');
  const emptyIdx = program.value.workouts.findIndex((w) => !w.exercises.length);
  if (emptyIdx !== -1) {
    current.value = emptyIdx;
    return (error.value = `« ${program.value.workouts[emptyIdx].name} » est vide : ajoute au moins un exercice ou supprime cette séance.`);
  }
  saving.value = true;
  try {
    const saved = await programs.save(program.value);
    if (!t.profile?.activeCustomProgramId) await t.saveProfile({ activeCustomProgramId: saved.id! });
    router.push('/programme?onglet=mine');
  } catch (e) {
    error.value = 'Enregistrement impossible. Vérifie les champs.';
    console.error(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <PageHeader eyebrow="Mon programme" :title="isEdit ? 'Modifier le programme' : 'Créer un programme'" back="/programme" />

  <ol v-if="!isEdit" class="steps" aria-label="Étapes">
    <li :class="{ on: step === 'start', done: step !== 'start' }"><span>1</span> Départ</li>
    <li :class="{ on: step === 'basics', done: step === 'build' }"><span>2</span> Infos</li>
    <li :class="{ on: step === 'build' }"><span>3</span> Séances</li>
  </ol>

  <!-- Étape 1 : comment commencer -->
  <section v-if="step === 'start'" class="choices">
    <RouterLink to="/programme?onglet=catalog" class="choice">
      <span class="ico"><LayoutGrid :size="26" /></span>
      <strong>Partir d'un programme tout prêt</strong>
      <span class="muted">Le plus simple. Choisis selon ton objectif (muscle, force, CrossFit, course, vélo…) et adapte-le si tu veux.</span>
      <span class="chip chip-accent">Recommandé</span>
    </RouterLink>
    <button class="choice" @click="step = 'basics'">
      <span class="ico"><PencilRuler :size="26" /></span>
      <strong>Créer de zéro</strong>
      <span class="muted">Tu choisis le nombre de séances, puis les exercices de chacune.</span>
    </button>
  </section>

  <!-- Étape 2 : infos -->
  <section v-else-if="step === 'basics'" class="card stack basics">
    <div>
      <label for="pname">Comment s'appelle ton programme ?</label>
      <input id="pname" v-model="program.name" placeholder="Ex. Mon programme salle" maxlength="60" @keyup.enter="startFromScratch" />
    </div>
    <div>
      <label>Combien de séances différentes par semaine ?</label>
      <div class="days">
        <button v-for="n in 6" :key="n" :class="{ on: sessionsPerWeek === n }" @click="sessionsPerWeek = n">{{ n }}</button>
      </div>
      <p class="muted small hint">Ex. 3 = trois séances (Séance 1, 2, 3) que tu enchaînes dans la semaine. Tu pourras en ajouter ou en retirer.</p>
    </div>
    <div>
      <label for="pweeks">Pendant combien de semaines ?</label>
      <select id="pweeks" v-model="program.durationWeeks">
        <option v-for="w in DURATIONS" :key="w" :value="w">{{ w }} semaines</option>
        <option :value="null">Sans date de fin</option>
      </select>
      <p class="muted small hint">À la fin, l'appli te le rappelle pour choisir la suite. Ton historique est gardé.</p>
    </div>
    <p v-if="error" class="notice">{{ error }}</p>
    <div class="row between">
      <button class="btn btn-ghost" @click="step = 'start'">Retour</button>
      <button class="btn" @click="startFromScratch">Continuer</button>
    </div>
  </section>

  <!-- Étape 3 : séances -->
  <template v-else>
    <div class="namebar">
      <div>
        <label for="pname2">Nom du programme</label>
        <input id="pname2" v-model="program.name" maxlength="60" />
      </div>
      <div>
        <label for="pweeks2">Durée</label>
        <select id="pweeks2" v-model="program.durationWeeks">
          <option v-for="w in DURATIONS" :key="w" :value="w">{{ w }} semaines</option>
          <option :value="null">Sans fin</option>
        </select>
      </div>
    </div>
    <p class="muted small rotation-hint">
      Chaque onglet est une séance. Elles s'enchaînent dans l'ordre sur tes jours d'entraînement (1 → 2 → 3 → 1…) :
      une séance par jour. Tu peux aussi fixer une séance à un jour dans le Calendrier.
    </p>

    <div class="sessions" role="tablist" aria-label="Séances">
      <button
        v-for="(w, i) in program.workouts" :key="w.id" role="tab" :aria-selected="i === current"
        class="session" :class="{ on: i === current, empty: !w.exercises.length }" @click="current = i"
      >
        {{ w.name }} <span class="n">{{ w.exercises.length }}</span>
      </button>
      <button v-if="program.workouts.length < 7" class="session add" @click="addWorkout"><Plus :size="16" /> Séance</button>
    </div>

    <div v-if="workout" class="builder">
      <section class="card main">
        <div class="row between wname-row">
          <input v-model="workout.name" class="wname" aria-label="Nom de la séance" maxlength="60" />
          <div class="row">
            <button class="icon-btn" aria-label="Aide" @click="showHelp = !showHelp"><CircleHelp :size="18" /></button>
            <button class="icon-btn" aria-label="Supprimer la séance" @click="removeWorkout"><Trash2 :size="16" /></button>
          </div>
        </div>

        <div v-if="showHelp" class="help">
          <p><strong>Séries</strong> : combien de fois tu fais l'exercice (ex. 3 séries).</p>
          <p><strong>Reps</strong> : répétitions par série, ou une durée pour le cardio (ex. « 8-12 », « 30 s », « 20 min »).</p>
          <p><strong>Repos</strong> : pause entre deux séries. Le chrono se lance tout seul quand tu valides une série pendant la séance.</p>
        </div>

        <div v-if="!workout.exercises.length" class="empty-session">
          <Dumbbell :size="36" />
          <p><strong>Cette séance est vide.</strong><br /><span class="muted">Ajoute les exercices que tu veux faire, dans l'ordre.</span></p>
          <button class="btn" @click="pickerOpen = true"><Plus :size="18" /> Ajouter des exercices</button>
        </div>

        <ol v-else class="exercises">
          <li v-for="(pe, ei) in workout.exercises" :key="`${pe.exerciseId}-${ei}`" class="ex">
            <div class="ex-head">
              <span class="num">{{ ei + 1 }}</span>
              <div class="ex-name">
                <strong>{{ exerciseOf(pe.exerciseId)?.name ?? pe.exerciseId }}</strong>
                <span class="muted small">{{ exerciseOf(pe.exerciseId)?.primaryMuscles.join(', ') }}</span>
              </div>
              <div class="row ex-actions">
                <button class="icon-btn" aria-label="Monter" :disabled="ei === 0" @click="move(workout.exercises, ei, -1)"><ArrowUp :size="15" /></button>
                <button class="icon-btn" aria-label="Descendre" :disabled="ei === workout.exercises.length - 1" @click="move(workout.exercises, ei, 1)"><ArrowDown :size="15" /></button>
                <button class="icon-btn" aria-label="Retirer" @click="workout.exercises.splice(ei, 1)"><Trash2 :size="15" /></button>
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
                <label :for="`reps-${ei}`">Reps / durée</label>
                <input :id="`reps-${ei}`" v-model="pe.reps" maxlength="20" class="reps" />
              </div>
              <div class="param">
                <label><Timer :size="12" /> Repos</label>
                <div class="stepper">
                  <button aria-label="Moins de repos" @click="pe.restSeconds = stepRest(pe.restSeconds, -1)"><Minus :size="14" /></button>
                  <span>{{ pe.restSeconds ? formatRest(pe.restSeconds) : 'aucun' }}</span>
                  <button aria-label="Plus de repos" @click="pe.restSeconds = stepRest(pe.restSeconds, 1)"><Plus :size="14" /></button>
                </div>
              </div>
            </div>
          </li>
        </ol>
        <button v-if="workout.exercises.length" class="btn btn-ghost btn-block" @click="pickerOpen = true"><Plus :size="18" /> Ajouter des exercices</button>
      </section>

      <aside class="card summary">
        <p class="eyebrow">Résumé de la séance</p>
        <MuscleMap :primary="muscles.primary" :secondary="muscles.secondary" />
        <div class="row wrap facts">
          <span class="chip"><Dumbbell :size="14" /> {{ workout.exercises.length }} exos · {{ totalSets }} séries</span>
          <span class="chip"><Clock :size="14" /> ~{{ estimateMinutes(workout) }} min</span>
        </div>
      </aside>
    </div>

    <p v-if="error" class="notice err">{{ error }}</p>
    <div class="savebar">
      <RouterLink to="/programme" class="btn btn-ghost">Annuler</RouterLink>
      <button class="btn" :disabled="saving" @click="save"><Save :size="18" /> Enregistrer</button>
    </div>

    <ExercisePicker
      v-if="pickerOpen && workout" :exercises="t.exercises" :target="workout.name"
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
.session.add { border-style: dashed; color: var(--accent); }

.builder { display: grid; gap: 0.9rem; }
@media (min-width: 1024px) { .builder { grid-template-columns: 1fr 280px; align-items: start; } .summary { position: sticky; top: 1.5rem; } }
.main { display: grid; gap: 0.9rem; }
.wname { font-family: var(--font-display); font-size: 1.25rem; text-transform: uppercase; font-weight: 600; background: transparent; border-color: var(--border); }
.wname-row { gap: 0.5rem; }
.help { display: grid; gap: 0.4rem; padding: 0.8rem; border-radius: 12px; background: color-mix(in srgb, var(--accent) 8%, var(--bg)); font-size: 0.88rem; }
.empty-session { display: grid; justify-items: center; text-align: center; gap: 0.75rem; padding: 2rem 1rem; border: 2px dashed var(--border); border-radius: var(--radius); }
.empty-session svg { color: var(--accent); }
.exercises { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.ex { background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.75rem; display: grid; gap: 0.7rem; }
.ex-head { display: flex; align-items: center; gap: 0.6rem; }
.num { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--gradient); color: var(--on-accent); font-family: var(--font-display); font-weight: 700; flex: none; }
.ex-name { flex: 1; display: grid; min-width: 0; }
.ex-actions { gap: 0.3rem; }
.ex-actions .icon-btn { width: 32px; height: 32px; }
.ex-actions .icon-btn:disabled { opacity: 0.35; cursor: default; }
.params { display: grid; grid-template-columns: 0.9fr 1fr 1.2fr; gap: 0.45rem; }
.param label { display: flex; align-items: center; gap: 0.2rem; font-size: 0.72rem; }
.stepper { display: flex; align-items: center; justify-content: space-between; height: 42px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.stepper button { width: 30px; height: 100%; border: 0; background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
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
