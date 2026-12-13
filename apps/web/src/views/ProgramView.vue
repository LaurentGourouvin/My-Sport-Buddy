<script setup lang="ts">
import { ArrowRight, CalendarDays, CalendarRange, Check, Copy, LayoutGrid, Pencil, Plus, Repeat, Star, Trash2 } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import GoalIcon from '../components/GoalIcon.vue';
import PageHeader from '../components/PageHeader.vue';
import ProgramMilestoneCard from '../components/ProgramMilestoneCard.vue';
import TemplateCard from '../components/TemplateCard.vue';
import { estimateMinutes, usePlan } from '../composables/useActiveProgram';
import { customMilestone } from '../services/milestone';
import { formatDate } from '../i18n';
import { relativeDay, sessionLetter, weekdayName } from '../services/schedule';
import { GOALS } from '../services/catalog';
import { enumLabel } from '../services/labels';
import type { CustomProgram, ProgramTemplate } from '../services/types';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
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

const activeId = computed(() => training.profile?.activeCustomProgramId ?? null);
const myPrograms = computed(() =>
  [...programs.custom].sort((a, b) => Number(b.id === activeId.value) - Number(a.id === activeId.value)),
);
const trainingDays = computed(() => training.profile?.trainingDays ?? [0, 2, 4]);
const daysLabel = computed(() => trainingDays.value.map((d) => weekdayName(d, 'short')).join(', '));
/** Prochaine séance prévue du programme actif (calendrier compris). */
const upcoming = usePlan(() => new Date(), () => 14);
const next = computed(() => upcoming.value.find((d) => d.planned) ?? null);
const nextWhen = computed(() => {
  const d = next.value;
  return d ? relativeDay(d.date) : '';
});
const progressOf = (p: CustomProgram) => customMilestone(p.startedOn, p.durationWeeks);
const endLabel = (date: string) => formatDate(date, { day: 'numeric', month: 'long' });
const rotation = (p: CustomProgram) => p.workouts.map((_, i) => sessionLetter(i)).join(' → ') + (p.workouts.length > 1 ? ` → ${sessionLetter(0)}…` : '');
/** Rythme de la boucle par rapport aux jours d'entraînement. */
const rotationPace = (p: CustomProgram) => {
  const diff = trainingDays.value.length - p.workouts.length;
  if (diff === 0) return 'programs.howEqual';
  return diff > 0 ? 'programs.howMore' : 'programs.howLess';
};
const doneCount = (p: CustomProgram) => programs.logs.filter((l) => l.workoutId.startsWith(`${p.id}/`)).length;

const templates = computed(() => training.templates.filter((x) => !goal.value || x.goal === goal.value));

function setTab(next: Tab) {
  tab.value = next;
  router.replace({ query: { onglet: next } });
}
async function activate(id: string | null) {
  await training.saveProfile({ activeCustomProgramId: id });
}
async function remove(id: string, name: string) {
  if (window.confirm(t('programs.confirmDelete', { name }))) await programs.remove(id);
  await training.loadDashboard();
}
/** Copie le modèle dans « Mes programmes » et l'active : un seul clic. */
async function choose(tpl: ProgramTemplate) {
  busy.value = true;
  try {
    const saved = await programs.save({
      name: tpl.name, description: tpl.summary, workouts: JSON.parse(JSON.stringify(tpl.workouts)), durationWeeks: tpl.durationWeeks,
    });
    await activate(saved.id!);
    flash.value = t('programs.activated', { name: tpl.name });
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

  <p v-if="flash && tab === 'mine'" class="notice flash"><Check :size="16" /> {{ flash }}</p>
  <ProgramMilestoneCard v-if="tab === 'mine'" />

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
    <article v-for="p in myPrograms" :key="p.id" class="card prog" :class="{ active: activeId === p.id }">
      <header class="row between wrap">
        <div>
          <span v-if="activeId === p.id" class="chip chip-accent"><Check :size="14" /> {{ t('programs.active') }}</span>
          <h2>{{ p.name }}</h2>
          <p v-if="p.description" class="muted small">{{ p.description }}</p>
        </div>
        <div class="row">
          <button v-if="activeId !== p.id" class="btn btn-sm" @click="activate(p.id!)">{{ t('programs.activate') }}</button>
          <button v-else class="btn btn-ghost btn-sm" @click="activate(null)">{{ t('programs.backToPlan') }}</button>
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
      <div v-if="progressOf(p) && activeId === p.id" class="progress" :aria-label="t('programs.weekAria', { week: progressOf(p)!.week, total: progressOf(p)!.totalWeeks })">
        <span :style="{ width: `${Math.min(100, (progressOf(p)!.week / progressOf(p)!.totalWeeks) * 100)}%` }" />
      </div>
      <p class="how small">
        <strong>{{ t('programs.howTitle') }}</strong> {{ t('programs.how', { n: p.workouts.length, rotation: rotation(p) }) }}
        <template v-if="activeId === p.id">
          {{ t('programs.howDays', { n: trainingDays.length, days: daysLabel }) }} {{ t(rotationPace(p)) }}
        </template>
      </p>
      <div class="workouts">
        <RouterLink v-for="(w, i) in p.workouts" :key="w.id" :to="`/seance/${p.id}/${w.id}`" class="w" :class="{ next: activeId === p.id && next?.planned?.id === w.id }">
          <span class="letter">{{ sessionLetter(i) }}</span>
          <span class="w-body">
            <span class="w-eyebrow">{{ t('programs.session', { letter: sessionLetter(i) }) }}<template v-if="activeId === p.id && next?.planned?.id === w.id"> · {{ t('programs.nextWhen', { when: nextWhen }) }}</template></span>
            <strong>{{ w.name }}</strong>
            <span class="muted small">{{ t('common.exosShort', w.exercises.length) }} · {{ t('common.approxMin', { n: estimateMinutes(w) }) }}</span>
          </span>
        </RouterLink>
      </div>
      <RouterLink v-if="activeId === p.id" to="/calendrier" class="link small"><CalendarDays :size="16" /> {{ t('programs.pickDays') }} <ArrowRight :size="14" /></RouterLink>
    </article>
  </div>

  <!-- Plan intégré -->
  <div v-else class="stack">
    <article v-for="p in training.phases" :key="p.id" class="card prog" :class="{ active: !activeId && p.id === training.currentPhase?.id }">
      <header class="row between wrap">
        <div>
          <span class="eyebrow">{{ t('programs.months', { start: p.startMonth, end: p.endMonth }, p.endMonth === p.startMonth ? 1 : 2) }} · {{ t('programs.perWeek', { n: p.sessionsPerWeek }) }}</span>
          <h2>{{ p.name }}</h2>
        </div>
        <div class="row">
          <span v-if="p.id === training.currentPhase?.id" class="chip chip-accent">{{ t('programs.current') }}</span>
          <RouterLink :to="`/programme/nouveau?depuis=${p.id}`" class="btn btn-ghost btn-sm"><Copy :size="15" /> {{ t('programs.adapt') }}</RouterLink>
        </div>
      </header>
      <p class="muted">{{ p.summary }}</p>
      <p class="notice small">{{ p.progression }}</p>
      <div class="workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${BASE_PROGRAM_ID}/${w.id}`" class="w">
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
.flash { margin-bottom: 1rem; }
.question { font-weight: 600; margin-bottom: 0.5rem; }
.goals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.45rem; margin-bottom: 1rem; }
@media (min-width: 720px) { .goals { grid-template-columns: repeat(4, 1fr); } }
.goal {
  display: flex; align-items: center; gap: 0.55rem; min-height: 50px; padding: 0 0.8rem; border-radius: 14px; cursor: pointer;
  background: var(--surface); border: 1px solid var(--border); color: var(--text); font: inherit; font-weight: 600; font-size: 0.88rem; text-align: left;
}
.goal svg { color: var(--accent); flex: none; }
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
.w.next .w-eyebrow { color: var(--accent); }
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
