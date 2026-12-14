<script setup lang="ts">
import { ArrowLeft, ArrowRight, CalendarDays, Check, Globe, Ruler, Scale, Target, User, Zap } from '@lucide/vue';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import GoalIcon from '../components/GoalIcon.vue';
import { formatNumber, LOCALES, setLocale, type Locale } from '../i18n';
import { GOALS } from '../services/catalog';
import { today } from '../services/format';
import { enumLabel } from '../services/labels';
import { nutritionGoalFor, suggestDays } from '../services/onboarding';
import { WEEK, weekdayName } from '../services/schedule';
import { ACTIVITY_LEVELS, type ProgramTemplate } from '../services/types';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

/**
 * Accueil de première connexion : 4 étapes pour que l'appli serve vraiment (accords, calories, programme, planning).
 * Tout reste modifiable ensuite dans Réglages ; à la fin, la visite guidée se lance.
 */
const STEPS = ['you', 'body', 'program', 'rhythm'] as const;
type Step = (typeof STEPS)[number];
const BASE = BASE_PROGRAM_ID;
const KEEP = 'keep';
const BASE_SESSIONS = 3;

const { t, locale } = useI18n();
const router = useRouter();
const training = useTrainingStore();
const programs = useProgramsStore();
const step = ref<Step>('you');
const index = computed(() => STEPS.indexOf(step.value));
const busy = ref(false);
const error = ref('');
const daysTouched = ref(false);

const form = reactive({
  firstName: '',
  sex: 'male' as 'male' | 'female',
  birthYear: null as number | null,
  heightCm: null as number | null,
  weightKg: null as number | null,
  targetWeightKg: 80,
  goal: 'prise de muscle' as string,
  program: BASE,
  trainingDays: [0, 2, 4] as number[],
  activityLevel: 'moderate' as (typeof ACTIVITY_LEVELS)[number],
  programStartDate: today(),
});
const hadProgram = ref(false);

onMounted(async () => {
  await Promise.all([training.loadDashboard(), training.loadCatalog(), programs.load()]);
  const p = training.profile!;
  hadProgram.value = p.programIds.some((id) => id !== BASE);
  Object.assign(form, {
    firstName: training.firstName,
    sex: p.sex, birthYear: p.birthYear, heightCm: p.heightCm, targetWeightKg: p.targetWeightKg,
    weightKg: training.weights.entries.at(-1)?.weightKg ?? null,
    trainingDays: [...p.trainingDays], activityLevel: p.activityLevel,
    programStartDate: p.programStartDate, program: hadProgram.value ? KEEP : BASE,
  });
});

const templates = computed(() => training.templates.filter((tpl) => tpl.goal === form.goal));
const chosenTemplate = computed<ProgramTemplate | undefined>(() => training.templates.find((tpl) => tpl.id === form.program));
const sessionsPerWeek = computed(() => chosenTemplate.value?.sessionsPerWeek ?? BASE_SESSIONS);
const gap = computed(() => (form.weightKg ? form.targetWeightKg - form.weightKg : null));

// Le programme proposé suit l'objectif ; les jours suivent le programme tant qu'on ne les a pas touchés.
watch(() => form.goal, (goal) => {
  if (form.program === KEEP) return;
  form.program = goal === 'prise de muscle' ? BASE : templates.value[0]?.id ?? BASE;
});
watch(sessionsPerWeek, (n) => {
  if (!daysTouched.value) form.trainingDays = suggestDays(n);
});
function toggleDay(day: number) {
  daysTouched.value = true;
  form.trainingDays = form.trainingDays.includes(day) ? form.trainingDays.filter((d) => d !== day) : [...form.trainingDays, day].sort((a, b) => a - b);
}

const between = (v: number | null, min: number, max: number) => v !== null && v >= min && v <= max;
const valid = computed(() => ({
  you: form.firstName.trim().length > 0 && between(form.birthYear, 1920, 2015) && between(form.heightCm, 120, 230),
  body: between(form.weightKg, 30, 250) && between(form.targetWeightKg, 40, 200),
  program: true,
  rhythm: form.trainingDays.length > 0 && !!form.programStartDate,
}));

const go = (delta: number) => (step.value = STEPS[index.value + delta]);
const changeLocale = async (code: Locale) => {
  await setLocale(code);
  await training.loadCatalog(true);
};

async function finish() {
  busy.value = true;
  error.value = '';
  try {
    const latest = training.weights.entries.at(-1)?.weightKg;
    if (form.weightKg && form.weightKg !== latest) await training.addWeight(today(), form.weightKg);
    if (chosenTemplate.value) await programs.adoptTemplate(chosenTemplate.value, true);
    else if (form.program === BASE) await programs.follow(BASE, true);
    await training.saveProfile({
      firstName: form.firstName.trim(), sex: form.sex, birthYear: form.birthYear, heightCm: form.heightCm,
      targetWeightKg: form.targetWeightKg, trainingDays: form.trainingDays, activityLevel: form.activityLevel,
      nutritionGoal: nutritionGoalFor(form.goal), programStartDate: form.programStartDate,
      onboardedAt: new Date().toISOString(), tourDoneAt: null,
    });
    await router.push('/');
  } catch {
    error.value = t('common.errSave');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="welcome">
    <header class="top">
      <span class="brand"><span class="logo"><Zap :size="18" :stroke-width="2.5" /></span>Reprise</span>
      <label class="lang"><Globe :size="16" aria-hidden="true" />
        <span class="sr-only">{{ t('settings.language') }}</span>
        <select :value="locale" @change="changeLocale(($event.target as HTMLSelectElement).value as Locale)">
          <option v-for="l in LOCALES" :key="l.code" :value="l.code">{{ l.label }}</option>
        </select>
      </label>
    </header>

    <div class="intro">
      <p class="eyebrow">{{ t('welcome.eyebrow') }}</p>
      <h1>{{ form.firstName ? t('welcome.hello', { name: form.firstName }) : t('welcome.helloAnon') }}</h1>
      <p class="muted">{{ t('welcome.lead') }}</p>
    </div>

    <ol class="progress" :aria-label="t('welcome.progress', { n: index + 1, total: STEPS.length })">
      <li v-for="(s, i) in STEPS" :key="s" :class="{ on: i === index, done: i < index }" :aria-current="i === index ? 'step' : undefined">
        <span class="num"><Check v-if="i < index" :size="14" /><template v-else>{{ i + 1 }}</template></span>
        <span class="label">{{ t(`welcome.steps.${s}`) }}</span>
      </li>
    </ol>

    <form class="card panel" @submit.prevent="index < STEPS.length - 1 ? go(1) : finish()">
      <!-- 1. Toi -->
      <template v-if="step === 'you'">
        <div class="card-title"><User :size="18" /><h2>{{ t('welcome.you.title') }}</h2></div>
        <div class="fields">
          <div class="full"><label for="fn">{{ t('welcome.you.firstName') }}</label><input id="fn" v-model="form.firstName" maxlength="40" autocomplete="given-name" /></div>
          <fieldset class="bare full">
            <legend class="field-label">{{ t('settings.sexLabel') }}</legend>
            <div class="options two">
              <label v-for="s in ['male', 'female'] as const" :key="s" class="option" :class="{ on: form.sex === s }">
                <input v-model="form.sex" type="radio" name="sex" class="sr-only" :value="s" />
                {{ t(`settings.sex.${s}`) }}
              </label>
            </div>
            <p class="hint">{{ t('welcome.you.sexHint') }}</p>
          </fieldset>
          <div><label for="by">{{ t('settings.birthYear') }}</label><input id="by" v-model.number="form.birthYear" type="number" inputmode="numeric" min="1920" max="2015" /></div>
          <div><label for="hc">{{ t('settings.height') }}</label><input id="hc" v-model.number="form.heightCm" type="number" inputmode="numeric" min="120" max="230" /></div>
          <p class="hint full"><Ruler :size="14" /> {{ t('welcome.you.bodyHint') }}</p>
        </div>
      </template>

      <!-- 2. Poids -->
      <template v-else-if="step === 'body'">
        <div class="card-title"><Scale :size="18" /><h2>{{ t('welcome.body.title') }}</h2></div>
        <div class="fields">
          <div><label for="wk">{{ t('welcome.body.weight') }}</label><input id="wk" v-model.number="form.weightKg" type="number" step="0.1" inputmode="decimal" /></div>
          <div><label for="tw">{{ t('settings.target') }}</label><input id="tw" v-model.number="form.targetWeightKg" type="number" step="0.5" inputmode="decimal" /></div>
        </div>
        <p v-if="gap !== null" class="gap-line">
          <Target :size="18" />
          <span>{{ gap === 0 ? t('welcome.body.keep') : t(gap > 0 ? 'welcome.body.gain' : 'welcome.body.lose', { n: formatNumber(Math.abs(gap)) }) }}</span>
        </p>
        <p class="hint">{{ t('welcome.body.hint') }}</p>
      </template>

      <!-- 3. Objectif et programme -->
      <template v-else-if="step === 'program'">
        <fieldset class="bare">
          <legend class="card-title"><Target :size="18" /><h2>{{ t('welcome.program.goal') }}</h2></legend>
          <div class="options goals">
            <label v-for="g in GOALS" :key="g" class="option goal" :class="{ on: form.goal === g }">
              <input v-model="form.goal" type="radio" name="goal" class="sr-only" :value="g" />
              <GoalIcon :goal="g" :size="22" /> {{ enumLabel('goalAction', g) }}
            </label>
          </div>
        </fieldset>
        <fieldset class="bare">
          <legend class="field-label">{{ t('welcome.program.choose') }}</legend>
          <div class="options programs">
            <label v-if="hadProgram" class="option program" :class="{ on: form.program === KEEP }">
              <input v-model="form.program" type="radio" name="program" class="sr-only" :value="KEEP" />
              <strong>{{ t('welcome.program.keep') }}</strong>
              <span class="muted small">{{ t('welcome.program.keepText') }}</span>
            </label>
            <label class="option program" :class="{ on: form.program === BASE }">
              <input v-model="form.program" type="radio" name="program" class="sr-only" :value="BASE" />
              <strong>{{ t('login.plan12') }}</strong>
              <span class="muted small">{{ t('welcome.program.baseText') }}</span>
            </label>
            <label v-for="tpl in templates" :key="tpl.id" class="option program" :class="{ on: form.program === tpl.id }">
              <input v-model="form.program" type="radio" name="program" class="sr-only" :value="tpl.id" />
              <strong>{{ tpl.name }}</strong>
              <span class="muted small">
                {{ t('welcome.program.perWeek', { n: tpl.sessionsPerWeek }) }} · {{ t('common.weeksCount', tpl.durationWeeks) }}
                · {{ enumLabel('level', tpl.level) }} · {{ enumLabel('location', tpl.location) }}
              </span>
            </label>
          </div>
          <p class="hint">{{ t('welcome.program.hint') }}</p>
        </fieldset>
      </template>

      <!-- 4. Rythme -->
      <template v-else>
        <fieldset class="bare">
          <legend class="card-title"><CalendarDays :size="18" /><h2>{{ t('welcome.rhythm.days') }}</h2></legend>
          <div class="days">
            <button
              v-for="d in WEEK" :key="d" type="button" class="day" :class="{ on: form.trainingDays.includes(d) }"
              :aria-pressed="form.trainingDays.includes(d)" :aria-label="weekdayName(d)" @click="toggleDay(d)"
            >{{ weekdayName(d, 'short') }}</button>
          </div>
          <p class="hint">{{ t('welcome.rhythm.daysHint', { n: sessionsPerWeek }) }}</p>
        </fieldset>
        <div class="fields">
          <div class="full">
            <label for="act">{{ t('nutrition.activity') }}</label>
            <select id="act" v-model="form.activityLevel">
              <option v-for="a in ACTIVITY_LEVELS" :key="a" :value="a">{{ t(`nutrition.act.${a}`) }}</option>
            </select>
          </div>
          <div class="full"><label for="sd">{{ t('settings.start') }}</label><input id="sd" v-model="form.programStartDate" type="date" /></div>
        </div>
      </template>

      <p v-if="error" class="notice small">{{ error }}</p>
      <div class="nav-buttons">
        <button v-if="index > 0" type="button" class="btn btn-ghost" @click="go(-1)"><ArrowLeft :size="18" /> {{ t('common.back') }}</button>
        <button class="btn" type="submit" :disabled="!valid[step] || busy">
          <template v-if="index < STEPS.length - 1">{{ t('common.continue') }} <ArrowRight :size="18" /></template>
          <template v-else>{{ t('welcome.finish') }} <Check :size="18" /></template>
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.welcome { max-width: 620px; margin: 0 auto; display: grid; gap: 1.25rem; padding-bottom: 2rem; }
.top { display: flex; justify-content: space-between; align-items: center; }
.brand { display: inline-flex; align-items: center; gap: 0.5rem; font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; }
.logo { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--gradient); color: var(--on-accent); }
.lang { display: inline-flex; align-items: center; gap: 0.4rem; margin: 0; color: var(--muted); }
.lang select { width: auto; min-height: 38px; padding: 0.3rem 0.6rem; }
.intro { display: grid; gap: 0.4rem; }
h1 { font-size: clamp(2rem, 8vw, 2.8rem); }
.progress { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.4rem; }
.progress li { display: grid; justify-items: center; gap: 0.3rem; text-align: center; color: var(--muted); font-size: 0.75rem; font-weight: 600; }
.progress li::before { content: ''; height: 4px; width: 100%; border-radius: 2px; background: var(--surface-2); order: -1; }
.progress li.done::before, .progress li.on::before { background: var(--gradient); }
.progress .num { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--surface-2); }
.progress .on { color: var(--text); }
.progress .on .num, .progress .done .num { background: var(--accent); color: var(--on-accent); }
@media (max-width: 400px) { .progress .label { display: none; } }
.panel { display: grid; gap: 1rem; }
.card-title h2 { font-size: 1.25rem; }
legend.card-title { display: flex; padding: 0; }
.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.full { grid-column: 1 / -1; }
.hint { display: flex; gap: 0.4rem; align-items: flex-start; margin-top: 0.35rem; color: var(--muted); font-size: 0.85rem; }
.hint svg { flex: none; margin-top: 2px; }
.options { display: grid; gap: 0.5rem; }
.options.two { grid-template-columns: 1fr 1fr; }
.goals { grid-template-columns: repeat(2, 1fr); }
@media (min-width: 560px) { .goals { grid-template-columns: repeat(3, 1fr); } }
.option { display: flex; align-items: center; gap: 0.55rem; min-height: 50px; margin: 0; padding: 0.6rem 0.8rem; border-radius: 12px;
  background: var(--bg); border: 2px solid var(--surface-2); font-weight: 500; cursor: pointer; }
.option.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, var(--bg)); }
.option:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.goal svg { color: var(--accent-text); flex: none; }
.program { display: grid; gap: 0.2rem; align-content: center; }
.gap-line { display: flex; align-items: center; gap: 0.5rem; padding: 0.8rem 1rem; border-radius: 12px; background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--accent-text); font-weight: 600; }
.days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; }
.day { min-width: 0; padding: 0; min-height: 48px; border-radius: 12px; border: 2px solid var(--surface-2); background: var(--bg); color: var(--text); font: inherit; font-weight: 600; font-size: 0.8rem; cursor: pointer; text-transform: capitalize; overflow: hidden; }
.day.on { background: var(--gradient); border-color: transparent; color: var(--on-accent); }
.nav-buttons { display: flex; gap: 0.6rem; justify-content: flex-end; }
.nav-buttons .btn { display: inline-flex; align-items: center; gap: 0.4rem; }
</style>
