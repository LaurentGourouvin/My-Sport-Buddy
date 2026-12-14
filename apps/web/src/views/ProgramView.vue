<script setup lang="ts">
import { ArrowRight, Cable, CalendarDays, CalendarRange, Check, Copy, Dumbbell, LayoutGrid, Pencil, Plus, Repeat, SkipForward, Star, Trash2, Undo2 } from '@lucide/vue';
import { computed, onMounted, ref, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import GoalIcon from '../components/GoalIcon.vue';
import PageHeader from '../components/PageHeader.vue';
import ProgramMilestones from '../components/ProgramMilestones.vue';
import TemplateCard from '../components/TemplateCard.vue';
import { estimateMinutes, useFollowedPrograms, usePlan } from '../composables/useFollowedPrograms';
import { customMilestone } from '../services/milestone';
import { formatDate } from '../i18n';
import { daysOfProgram, MAX_FOLLOWED, relativeDay, sessionLetter, weekdayName } from '../services/schedule';
import { GOALS } from '../services/catalog';
import { enumLabel } from '../services/labels';
import type { CustomProgram, Phase, ProgramTemplate } from '../services/types';
import { BANDS_PLAN_ID, BASE_PROGRAM_ID, BUILT_IN_PLAN_IDS, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

type Tab = 'catalog' | 'mine' | 'base';
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const tab = ref<Tab>((route.query.onglet as Tab) || 'mine');
const goal = ref('');
const busy = ref(false);
const flash = ref('');

onMounted(async () => {
  await Promise.all([training.loadCatalog(), training.loadDashboard(), programs.load()]);
  if (!route.query.onglet && !programs.custom.length) tab.value = 'catalog';
});

const { followed, isFollowed, schedule } = useFollowedPrograms();
const full = computed(() => (training.profile?.programIds.length ?? 0) >= MAX_FOLLOWED);
const isMain = (id: string) => training.profile?.programIds[0] === id;
const myPrograms = computed(() =>
  [...programs.custom].sort((a, b) => Number(isFollowed(b.id!)) - Number(isFollowed(a.id!))),
);
/** Jours de la semaine où le programme a une séance (semaine type du calendrier). */
const daysOf = (id: string) => daysOfProgram(schedule.value, id);
const daysLabel = (id: string) => daysOf(id).map((d) => weekdayName(d, 'short')).join(', ');
/** Prochaine séance prévue de chaque programme suivi (calendrier compris). */
const upcoming = usePlan(() => new Date(), () => 21);
function nextOf(programId: string) {
  for (const d of upcoming.value) {
    const s = d.planned.find((x) => x.programId === programId);
    if (s) return { workoutId: s.workout.id, when: relativeDay(d.date) };
  }
  return null;
}
const isNext = (programId: string, workoutId: string) => nextOf(programId)?.workoutId === workoutId;
const progressOf = (p: CustomProgram) => customMilestone(p.startedOn, p.durationWeeks);
const endLabel = (date: string) => formatDate(date, { day: 'numeric', month: 'long' });
const rotation = (p: CustomProgram) => p.workouts.map((_, i) => sessionLetter(i)).join(' → ') + (p.workouts.length > 1 ? ` → ${sessionLetter(0)}…` : '');
/** Rythme de la boucle par rapport aux jours d'entraînement. */
const rotationPace = (p: CustomProgram) => {
  const diff = daysOf(p.id!).length - p.workouts.length;
  if (diff === 0) return 'programs.howEqual';
  return diff > 0 ? 'programs.howMore' : 'programs.howLess';
};
const doneCount = (p: CustomProgram) => programs.logs.filter((l) => l.workoutId.startsWith(`${p.id}/`)).length;

/** Plan 12 mois affiché : celui demandé dans l'adresse, sinon celui suivi, sinon le plan en salle. */
const PLAN_ICONS: Record<string, Component> = { [BASE_PROGRAM_ID]: Dumbbell, [BANDS_PLAN_ID]: Cable };
const PLAN_KEYS: Record<string, string> = { [BASE_PROGRAM_ID]: 'gym', [BANDS_PLAN_ID]: 'bands' };
const plan = ref<string>(BUILT_IN_PLAN_IDS.includes(route.query.plan as string) ? (route.query.plan as string) : '');
const shownPlan = computed(() => plan.value || BUILT_IN_PLAN_IDS.find((id) => isFollowed(id)) || BASE_PROGRAM_ID);
const planName = (id: string, full = false) => t(`programs.plan.${PLAN_KEYS[id]}${full ? 'Full' : ''}`);
function setPlan(id: string) {
  plan.value = id;
  router.replace({ query: { onglet: 'base', plan: id } });
}

/** Position d'une phase par rapport à la phase en cours du plan affiché (négatif = déjà passée). */
const phaseOffset = (p: Phase) => {
  const phases = training.phasesOf(shownPlan.value);
  return phases.findIndex((x) => x.id === p.id) - phases.findIndex((x) => x.id === training.currentPhaseOf(shownPlan.value)?.id);
};
const nextPhase = computed(() => training.phasesOf(shownPlan.value).find((p) => phaseOffset(p) === 1));
/** Commence une phase aujourd'hui (avant la date, ou retour en arrière) : les suivantes se décalent, l'historique reste. */
async function startPhase(p: Phase) {
  const key = phaseOffset(p) < 0 ? 'programs.confirmPhaseBack' : 'programs.confirmPhaseNext';
  if (!window.confirm(t(key, { name: p.name }))) return;
  busy.value = true;
  try {
    await training.startPhase(shownPlan.value, p.id);
    flash.value = t('programs.phaseStarted', { name: p.name });
  } finally {
    busy.value = false;
  }
}

const templates = computed(() => training.templates.filter((x) => !goal.value || x.goal === goal.value));

function setTab(next: Tab) {
  tab.value = next;
  router.replace({ query: { onglet: next } });
}
async function toggleFollow(id: string, name: string) {
  busy.value = true;
  try {
    if (isFollowed(id)) await programs.unfollow(id);
    else await programs.follow(id);
    flash.value = isFollowed(id) ? t('programs.followed', { name }) : '';
  } finally {
    busy.value = false;
  }
}
async function remove(id: string, name: string) {
  if (window.confirm(t('programs.confirmDelete', { name }))) await programs.remove(id);
  await training.loadDashboard();
}
/** Copie le modèle dans « Mes programmes » et le suit (s'il reste de la place) : un seul clic. */
async function choose(tpl: ProgramTemplate) {
  busy.value = true;
  try {
    const followedNow = await programs.adoptTemplate(tpl);
    flash.value = t(followedNow ? 'programs.followed' : 'programs.copiedFull', { name: tpl.name, n: MAX_FOLLOWED });
    setTab('mine');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <PageHeader :eyebrow="t('programs.eyebrow')" :title="t('programs.title')" :subtitle="t('programs.subtitle')">
    <RouterLink to="/programme/nouveau" class="btn"><Plus :size="18" /> {{ t('common.create') }}</RouterLink>
  </PageHeader>

  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'catalog'" :class="{ on: tab === 'catalog' }" @click="setTab('catalog')">
      <LayoutGrid :size="16" /> {{ t('programs.tab.catalog') }}
    </button>
    <button role="tab" :aria-selected="tab === 'mine'" :class="{ on: tab === 'mine' }" @click="setTab('mine')">
      <Star :size="16" /> {{ t('programs.tab.mine') }} <span class="count">{{ programs.custom.length }}</span>
    </button>
    <button role="tab" :aria-selected="tab === 'base'" :class="{ on: tab === 'base' }" @click="setTab('base')">
      <CalendarRange :size="16" /> {{ t('programs.tab.base') }}
    </button>
  </div>

  <p v-if="flash && tab !== 'catalog'" class="notice flash"><Check :size="16" /> {{ flash }}</p>
  <p v-if="tab !== 'catalog'" class="muted small follow-hint">
    {{ t('programs.followHint', { n: followed.length, max: MAX_FOLLOWED }, followed.length) }}
    <RouterLink v-if="followed.length > 1" to="/calendrier" class="link">{{ t('programs.pickDaysShort') }}</RouterLink>
  </p>
  <ProgramMilestones v-if="tab === 'mine'" />

  <!-- Catalogue -->
  <template v-if="tab === 'catalog'">
    <p class="muted question">{{ t('programs.question') }}</p>
    <div class="goals">
      <button class="goal" :class="{ on: !goal }" @click="goal = ''"><LayoutGrid :size="20" /><span>{{ t('common.all') }}</span></button>
      <button v-for="g in GOALS" :key="g" class="goal" :class="{ on: goal === g }" @click="goal = g">
        <GoalIcon :goal="g" :size="20" /><span>{{ enumLabel('goalAction', g) }}</span>
      </button>
    </div>
    <div class="grid grid-2">
      <TemplateCard
        v-for="tpl in templates" :key="tpl.id" :template="tpl" :busy="busy"
        @choose="choose(tpl)" @customize="router.push(`/programme/nouveau?modele=${tpl.id}`)"
      />
    </div>
  </template>

  <!-- Programmes perso -->
  <div v-else-if="tab === 'mine'" class="stack">
    <div v-if="!programs.custom.length" class="card empty">
      <Star :size="36" />
      <p>{{ t('programs.empty') }}</p>
      <div class="row wrap" style="justify-content: center">
        <button class="btn" @click="setTab('catalog')"><LayoutGrid :size="18" /> {{ t('programs.seeCatalog') }}</button>
        <RouterLink to="/programme/nouveau" class="btn btn-ghost"><Plus :size="18" /> {{ t('programs.fromScratch') }}</RouterLink>
      </div>
    </div>
    <article v-for="p in myPrograms" :key="p.id" class="card prog" :class="{ active: isFollowed(p.id!) }">
      <header class="row between wrap">
        <div>
          <span v-if="isFollowed(p.id!)" class="chip chip-accent"><Check :size="14" /> {{ t(isMain(p.id!) && followed.length > 1 ? 'programs.main' : 'programs.active') }}</span>
          <h2>{{ p.name }}</h2>
          <p v-if="p.description" class="muted small">{{ p.description }}</p>
        </div>
        <div class="row">
          <button v-if="isFollowed(p.id!)" class="btn btn-ghost btn-sm" :disabled="busy" @click="toggleFollow(p.id!, p.name)">{{ t('programs.unfollow') }}</button>
          <button v-else class="btn btn-sm" :disabled="busy || full" :title="full ? t('programs.fullHint', { n: MAX_FOLLOWED }) : undefined" @click="toggleFollow(p.id!, p.name)">{{ t('programs.follow') }}</button>
          <RouterLink :to="`/programme/${p.id}/modifier`" class="icon-btn" :aria-label="t('common.edit')"><Pencil :size="16" /></RouterLink>
          <button class="icon-btn" :aria-label="t('common.delete')" @click="remove(p.id!, p.name)"><Trash2 :size="16" /></button>
        </div>
      </header>
      <div class="facts row wrap">
        <span class="chip"><Repeat :size="14" /> {{ t('programs.loop', p.workouts.length) }}</span>
        <span v-if="progressOf(p)" class="chip">{{ t('programs.weekOf', { week: progressOf(p)!.week, total: progressOf(p)!.totalWeeks, end: endLabel(progressOf(p)!.endDate) }) }}</span>
        <span v-else-if="p.durationWeeks" class="chip">{{ t('common.weeksCount', p.durationWeeks) }}</span>
        <span v-if="doneCount(p)" class="chip"><Check :size="14" /> {{ t('programs.doneCount', doneCount(p)) }}</span>
      </div>
      <div v-if="progressOf(p) && isFollowed(p.id!)" class="progress" :aria-label="t('programs.weekAria', { week: progressOf(p)!.week, total: progressOf(p)!.totalWeeks })">
        <span :style="{ width: `${Math.min(100, (progressOf(p)!.week / progressOf(p)!.totalWeeks) * 100)}%` }" />
      </div>
      <p class="how small">
        <strong>{{ t('programs.howTitle') }}</strong> {{ t('programs.how', { n: p.workouts.length, rotation: rotation(p) }) }}
        <template v-if="isFollowed(p.id!) && daysOf(p.id!).length">
          {{ t('programs.howDays', { n: daysOf(p.id!).length, days: daysLabel(p.id!) }, daysOf(p.id!).length) }} {{ t(rotationPace(p)) }}
        </template>
        <template v-else-if="isFollowed(p.id!)">{{ t('programs.noDays') }}</template>
      </p>
      <div class="workouts">
        <RouterLink v-for="(w, i) in p.workouts" :key="w.id" :to="`/seance/${p.id}/${w.id}`" class="w" :class="{ next: isNext(p.id!, w.id) }">
          <span class="letter">{{ sessionLetter(i) }}</span>
          <span class="w-body">
            <span class="w-eyebrow">{{ t('programs.session', { letter: sessionLetter(i) }) }}<template v-if="isNext(p.id!, w.id)"> · {{ t('programs.nextWhen', { when: nextOf(p.id!)?.when }) }}</template></span>
            <strong>{{ w.name }}</strong>
            <span class="muted small">{{ t('common.exosShort', w.exercises.length) }} · {{ t('common.approxMin', { n: estimateMinutes(w) }) }}</span>
          </span>
        </RouterLink>
      </div>
      <RouterLink v-if="isFollowed(p.id!)" to="/calendrier" class="link small"><CalendarDays :size="16" /> {{ t('programs.pickDays') }} <ArrowRight :size="14" /></RouterLink>
    </article>
  </div>

  <!-- Plans intégrés (salle, élastiques) -->
  <div v-else class="stack">
    <div class="goals plans" role="radiogroup" :aria-label="t('programs.tab.base')">
      <button v-for="id in BUILT_IN_PLAN_IDS" :key="id" class="goal" role="radio" :aria-checked="shownPlan === id" :class="{ on: shownPlan === id }" @click="setPlan(id)">
        <component :is="PLAN_ICONS[id]" :size="20" /><span>{{ planName(id) }}</span>
      </button>
    </div>
    <article v-for="p in training.phasesOf(shownPlan)" :key="p.id" class="card prog" :class="{ active: isFollowed(shownPlan) && p.id === training.currentPhaseOf(shownPlan)?.id }">
      <header class="row between wrap">
        <div>
          <span class="eyebrow">{{ t('programs.months', { start: p.startMonth, end: p.endMonth }, p.endMonth === p.startMonth ? 1 : 2) }} · {{ t('programs.perWeek', { n: p.sessionsPerWeek }) }}</span>
          <h2>{{ p.name }}</h2>
        </div>
        <div class="row wrap">
          <template v-if="p.id === training.currentPhaseOf(shownPlan)?.id">
            <span class="chip chip-accent">{{ t('programs.current') }}</span>
            <button v-if="isFollowed(shownPlan) && nextPhase" class="btn btn-sm" :disabled="busy" @click="startPhase(nextPhase)"><SkipForward :size="15" /> {{ t('programs.phaseNext') }}</button>
            <button v-if="isFollowed(shownPlan)" class="btn btn-ghost btn-sm" :disabled="busy" @click="toggleFollow(shownPlan, planName(shownPlan, true))">{{ t('programs.unfollow') }}</button>
            <button v-else class="btn btn-sm" :disabled="busy || full" :title="full ? t('programs.fullHint', { n: MAX_FOLLOWED }) : undefined" @click="toggleFollow(shownPlan, planName(shownPlan, true))">{{ t('programs.follow') }}</button>
          </template>
          <template v-else-if="isFollowed(shownPlan)">
            <button v-if="phaseOffset(p) < 0" class="btn btn-ghost btn-sm" :disabled="busy" @click="startPhase(p)"><Undo2 :size="15" /> {{ t('programs.phaseBack') }}</button>
            <button v-else class="btn btn-ghost btn-sm" :disabled="busy" @click="startPhase(p)"><SkipForward :size="15" /> {{ t('programs.phaseStart') }}</button>
          </template>
          <RouterLink :to="`/programme/nouveau?depuis=${p.id}`" class="btn btn-ghost btn-sm"><Copy :size="15" /> {{ t('programs.adapt') }}</RouterLink>
        </div>
      </header>
      <p class="muted">{{ p.summary }}</p>
      <p class="notice small">{{ p.progression }}</p>
      <div class="workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${shownPlan}/${w.id}`" class="w">
          <strong>{{ w.name }}</strong>
          <span class="muted small">{{ t('common.exosShort', w.exercises.length) }} · {{ t('common.approxMin', { n: estimateMinutes(w) }) }}</span>
        </RouterLink>
      </div>
    </article>
  </div>
</template>

<style scoped>
.tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.3rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
.tabs button {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-height: 42px; border: 0; border-radius: 10px;
  background: transparent; color: var(--muted); font: inherit; font-weight: 600; font-size: 0.82rem; cursor: pointer; padding: 0 0.3rem; white-space: nowrap;
}
.tabs button.on { background: var(--surface-2); color: var(--text); }
.count { font-size: 0.72rem; background: var(--bg); padding: 0 0.4rem; border-radius: 999px; }
@media (max-width: 480px) { .tabs button svg { display: none; } }
@media (min-width: 720px) { .tabs { width: 620px; } .tabs button { font-size: 0.92rem; } }
.flash { margin-bottom: 0.6rem; }
.follow-hint { margin: 0 0 1rem; }
.question { font-weight: 600; margin-bottom: 0.5rem; }
.goals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.45rem; margin-bottom: 1rem; }
@media (min-width: 720px) { .goals { grid-template-columns: repeat(4, 1fr); } }
.goals.plans { grid-template-columns: repeat(2, 1fr); margin-bottom: 0; }
.goal {
  display: flex; align-items: center; gap: 0.55rem; min-height: 50px; padding: 0 0.8rem; border-radius: 14px; cursor: pointer;
  background: var(--surface); border: 1px solid var(--border); color: var(--text); font: inherit; font-weight: 600; font-size: 0.88rem; text-align: left;
}
.goal svg { color: var(--accent-text); flex: none; }
.goal.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); }
.prog { display: grid; gap: 0.75rem; }
.prog.active { border-color: var(--accent); }
.prog h2 { margin-top: 0.3rem; }
.workouts { display: grid; gap: 0.5rem; }
@media (min-width: 720px) { .workouts { grid-template-columns: repeat(2, 1fr); } }
.w { display: flex; gap: 0.75rem; align-items: center; padding: 0.75rem 0.9rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); color: var(--text); }
.w:hover, .w.next { border-color: var(--accent); }
.w-body { display: grid; gap: 0.1rem; min-width: 0; }
.w-eyebrow { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
.w.next .w-eyebrow { color: var(--accent-text); }
.letter {
  flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px;
  background: var(--surface-2); font-family: var(--font-display, inherit); font-weight: 700; font-size: 1.1rem;
}
.w.next .letter { background: var(--gradient); color: var(--on-accent); }
.facts { gap: 0.4rem; }
.how { margin: 0; padding: 0.65rem 0.8rem; border-radius: 10px; background: var(--bg); color: var(--muted); line-height: 1.5; }
.how strong { color: var(--text); }
.link { display: inline-flex; align-items: center; gap: 0.35rem; }
</style>
