<script setup lang="ts">
import { CalendarCheck, CalendarDays, Check, ChevronRight, Clock, Drumstick, Flame, Moon, Play, Scale, Settings, Target } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import LevelCard from '../components/LevelCard.vue';
import MuscleMap from '../components/MuscleMap.vue';
import ProgramMilestones from '../components/ProgramMilestones.vue';
import StatTile from '../components/StatTile.vue';
import { estimateMinutes, useFollowedPrograms, usePlan } from '../composables/useFollowedPrograms';
import { formatDate, formatNumber } from '../i18n';
import { fetchGamification } from '../services/gamification';
import { planStartOf } from '../services/milestone';
import { relativeDay, weekday, weekdayName } from '../services/schedule';
import type { Gamification } from '../services/types';
import { useSessionStore } from '../stores/session';
import { BASE_PROGRAM_ID, isBuiltInPlan, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const { main, byId } = useFollowedPrograms();
const session = useSessionStore();

// Planning : 7 prochains jours (bandeau) et 14 prochains jours (séance du jour / prochaine séance).
const week = usePlan(() => new Date(), () => 7);
const upcoming = usePlan(() => new Date(), () => 14);
const todayPlan = computed(() => upcoming.value[0]);
const nextPlanned = computed(() => upcoming.value.find((d) => d.planned.length) ?? null);
/** Séance mise en avant : la première prévue, sinon la première du programme principal. */
const heroSession = computed(() => {
  const planned = nextPlanned.value?.planned[0];
  if (planned) return { programId: planned.programId, workout: planned.workout };
  return main.value?.workouts.length ? { programId: main.value.programId, workout: main.value.workouts[0] } : null;
});
const active = computed(() => (heroSession.value ? byId(heroSession.value.programId) ?? null : null));
const nextWorkout = computed(() => heroSession.value?.workout ?? null);
/** Les autres séances prévues le même jour (autres programmes suivis). */
const sameDay = computed(() => nextPlanned.value?.planned.slice(1) ?? []);
const plannedToday = computed(() => !!todayPlan.value?.planned.length);
const heroTitle = computed(() => {
  if (plannedToday.value) return t('dashboard.heroToday');
  if (todayPlan.value?.done.length) return t('dashboard.heroDone');
  return t('dashboard.heroRest');
});
const nextDayLabel = computed(() => {
  const d = nextPlanned.value;
  return !d || d.isToday ? '' : relativeDay(d.date);
});

const game = ref<Gamification | null>(null);
onMounted(async () => {
  fetchGamification().then((g) => (game.value = g)).catch(() => undefined);
  await Promise.all([training.loadCatalog(), training.loadDashboard(), programs.load()]);
});

const todayLabel = computed(() => formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }));
const shortDay = (date: string) => weekdayName(weekday(new Date(`${date}T12:00:00`)), 'short');
const lastWeight = computed(() => training.weights.entries.at(-1)?.weightKg ?? null);
const startWeight = computed(() => training.weights.entries[0]?.weightKg ?? null);
const target = computed(() => training.profile?.targetWeightKg ?? 80);
const weightProgress = computed(() => {
  if (!lastWeight.value || !startWeight.value || target.value <= startWeight.value) return 0;
  return Math.min(100, Math.max(0, ((lastWeight.value - startWeight.value) / (target.value - startWeight.value)) * 100));
});
/** Mois du plan 12 mois affiché (celui de la séance du jour, sinon le plan en salle), décalé si on a changé de phase. */
const month = computed(() => {
  if (!training.profile) return 1;
  const planId = active.value && isBuiltInPlan(active.value.programId) ? active.value.programId : BASE_PROGRAM_ID;
  const s = new Date(planStartOf(training.profile, planId));
  const n = new Date();
  return Math.min(12, Math.max(1, (n.getFullYear() - s.getFullYear()) * 12 + n.getMonth() - s.getMonth() + 1));
});
const nextMuscles = computed(() => {
  const w = nextWorkout.value;
  if (!w) return { primary: [], secondary: [] };
  const ex = w.exercises.map((e) => training.exerciseById(e.exerciseId)).filter((e) => !!e);
  return { primary: [...new Set(ex.flatMap((e) => e.primaryMuscles))], secondary: [...new Set(ex.flatMap((e) => e.secondaryMuscles))] };
});
</script>

<template>
  <header class="hello row between">
    <div>
      <p class="eyebrow">{{ todayLabel }}</p>
      <h1>{{ t('dashboard.hello', { name: training.firstName }) }}</h1>
    </div>
    <RouterLink to="/reglages" data-tour="settings" class="icon-btn settings-btn" :aria-label="t('dashboard.settings')"><Settings :size="18" /></RouterLink>
  </header>

  <ProgramMilestones />

  <section v-if="active && nextWorkout" class="hero">
    <div class="hero-text">
      <span class="chip chip-accent">{{ active.custom ? t('dashboard.myProgram') : t('dashboard.monthOf', { m: month }) }} · {{ active.name }}</span>
      <p class="eyebrow next row">
        <Check v-if="todayPlan?.done.length && !plannedToday" :size="14" />
        <Moon v-else-if="!plannedToday" :size="14" />
        {{ heroTitle }}<template v-if="nextDayLabel"> · {{ t('dashboard.nextSession', { day: nextDayLabel }) }}</template>
      </p>
      <h2 class="display">{{ nextWorkout.name }}</h2>
      <div class="row wrap meta">
        <span class="row"><Flame :size="16" /> {{ t('common.exercisesCount', nextWorkout.exercises.length) }}</span>
        <span class="row"><Clock :size="16" /> {{ t('common.approxMin', { n: estimateMinutes(nextWorkout) }) }}</span>
      </div>
      <RouterLink v-if="session.active" :to="`/seance/${session.active.key}`" class="btn go"><Play :size="18" /> {{ t('dashboard.resume') }}</RouterLink>
      <RouterLink v-else :to="`/seance/${active.programId}/${nextWorkout.id}`" class="btn go">
        <Play :size="18" /> {{ t(plannedToday ? 'common.startSession' : 'common.viewSession') }}
      </RouterLink>
      <div class="row wrap others">
        <RouterLink
          v-for="w in active.workouts.filter((x) => x.id !== nextWorkout?.id)"
          :key="w.id"
          :to="`/seance/${active.programId}/${w.id}`"
          class="chip"
        >{{ w.name }}</RouterLink>
      </div>
    </div>
    <MuscleMap :primary="nextMuscles.primary" :secondary="nextMuscles.secondary" class="hero-map" />
    <div v-if="sameDay.length" class="same-day">
      <p class="eyebrow">{{ t('dashboard.alsoPlanned') }}</p>
      <RouterLink v-for="s in sameDay" :key="s.programId" :to="`/seance/${s.programId}/${s.workout.id}`" class="same-day-item">
        <span class="grow">
          <strong>{{ s.workout.name }}</strong>
          <span class="small">{{ byId(s.programId)?.name }} · {{ t('common.approxMin', { n: estimateMinutes(s.workout) }) }}</span>
        </span>
        <Play :size="16" />
      </RouterLink>
    </div>
  </section>

  <RouterLink to="/calendrier" class="card weekstrip" :aria-label="t('dashboard.openCalendar')">
    <div class="row between ws-head">
      <span class="row"><CalendarDays :size="18" class="accent" /><strong class="display">{{ t('dashboard.next7') }}</strong></span>
      <span class="small link">{{ t('dashboard.calendar') }} <ChevronRight :size="16" /></span>
    </div>
    <div class="ws-days">
      <div v-for="d in week" :key="d.date" class="ws-day" :class="{ today: d.isToday, done: d.done.length && !d.planned.length, planned: d.planned.length }">
        <span class="ws-name">{{ d.isToday ? t('common.todayShort') : shortDay(d.date) }}</span>
        <span class="ws-dot"><Check v-if="d.done.length" :size="14" :stroke-width="3" /><template v-else>{{ Number(d.date.slice(8)) }}</template></span>
        <span class="ws-lbl">{{ d.planned.length ? d.planned.map((s) => s.workout.name).join(' + ') : d.done.length ? t('dashboard.done') : '' }}</span>
      </div>
    </div>
  </RouterLink>

  <LevelCard v-if="game" :data="game" />

  <section class="tiles">
    <StatTile :icon="Scale" :label="t('dashboard.weight')" :value="lastWeight ?? '—'" unit="kg" :hint="lastWeight ? undefined : t('dashboard.firstWeighIn')" />
    <StatTile :icon="Target" :label="t('dashboard.goal')" :value="target" unit="kg"
      :hint="lastWeight ? t('dashboard.remaining', { n: formatNumber(Math.max(0, target - lastWeight)) }) : undefined" />
    <StatTile :icon="CalendarCheck" :label="t('dashboard.sessions7')" :value="programs.sessionsThisWeek" :hint="t('dashboard.goalN', { n: training.profile?.trainingDays.length ?? 3 })" />
    <StatTile :icon="Drumstick" :label="t('dashboard.proteinDay')" :value="Math.round((lastWeight ?? 71) * 2)" unit="g" />
  </section>

  <div class="grid grid-2">
    <section class="card">
      <div class="card-title"><Target :size="18" /><h2>{{ t('dashboard.towards', { n: target }) }}</h2></div>
      <div class="progress"><span :style="{ width: `${weightProgress}%` }" /></div>
      <p class="muted small gap">
        {{ startWeight && lastWeight ? t('dashboard.startToday', { start: startWeight, now: lastWeight }) : t('dashboard.weighTip') }}
      </p>
      <RouterLink to="/progression" class="link">{{ t('dashboard.addWeight') }} <ChevronRight :size="16" /></RouterLink>
    </section>
    <section class="card">
      <div class="card-title"><CalendarCheck :size="18" /><h2>{{ t('dashboard.year') }}</h2></div>
      <div class="months">
        <span v-for="m in 12" :key="m" :class="{ done: m < month, now: m === month }">{{ m }}</span>
      </div>
      <p class="muted small gap">{{ t('dashboard.yearPlan') }}</p>
      <RouterLink to="/programme" class="link">{{ t('dashboard.seePrograms') }} <ChevronRight :size="16" /></RouterLink>
    </section>
  </div>
</template>

<style scoped>
.hello { margin-bottom: 1.25rem; align-items: flex-start; }
@media (min-width: 1024px) { .settings-btn { display: none; } }
.accent { color: var(--accent-text); }
.weekstrip { display: grid; gap: 0.75rem; margin-bottom: 1rem; color: var(--text); }
.weekstrip:hover { border-color: var(--accent); }
.ws-head .row { gap: 0.5rem; }
.ws-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.3rem; }
.ws-day { display: grid; justify-items: center; gap: 0.25rem; min-width: 0; }
.ws-name { font-size: 0.68rem; font-weight: 700; color: var(--muted); text-transform: uppercase; }
.ws-dot { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--surface-2); font-weight: 700; font-size: 0.85rem; }
.ws-day.planned .ws-dot { border: 2px solid var(--accent); }
.ws-day.done .ws-dot { background: var(--gradient); color: var(--on-accent); }
.ws-day.today .ws-name { color: var(--accent-text); }
.ws-lbl { font-size: 0.62rem; color: var(--muted); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hello .eyebrow { text-transform: capitalize; }
.hero {
  position: relative; overflow: hidden; display: grid; grid-template-columns: 1fr 120px; gap: 1rem; align-items: center;
  padding: 1.25rem; border-radius: 22px; margin-bottom: 1rem;
  background:
    radial-gradient(120% 120% at 100% 0%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 60%),
    repeating-linear-gradient(135deg, transparent 0 18px, color-mix(in srgb, var(--accent) 4%, transparent) 18px 19px),
    var(--surface);
  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
}
.hero-text { display: grid; gap: 0.5rem; justify-items: start; }
.next { margin-top: 0.5rem; }
.hero h2 { font-size: 2rem; }
.meta { gap: 1rem; color: var(--muted); font-size: 0.9rem; }
.go { margin-top: 0.5rem; }
.others { gap: 0.35rem; margin-top: 0.25rem; }
.same-day { grid-column: 1 / -1; display: grid; gap: 0.35rem; margin-top: 0.25rem; }
@media (min-width: 720px) { .same-day { grid-template-columns: repeat(2, minmax(0, 1fr)); } .same-day .eyebrow { grid-column: 1 / -1; } }
.same-day .eyebrow { margin: 0; }
.same-day-item {
  display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.75rem; border-radius: var(--radius, 12px);
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent); color: inherit; text-decoration: none;
}
.same-day-item .grow { display: grid; min-width: 0; flex: 1; }
.same-day-item strong { line-height: 1.25; }
.same-day-item .small { opacity: 0.75; }
.same-day-item svg { flex: none; }
.others .chip { color: var(--muted); }
.hero-map { width: 100%; }
@media (min-width: 720px) {
  .hero { grid-template-columns: 1fr 260px; padding: 2rem; }
  .hero h2 { font-size: 2.8rem; }
}
.tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 1rem; }
@media (min-width: 1024px) { .tiles { grid-template-columns: repeat(4, 1fr); } }
.gap { margin: 0.6rem 0; }
.link { display: inline-flex; align-items: center; gap: 0.2rem; font-weight: 600; font-size: 0.9rem; }
.months { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; }
.months span {
  display: grid; place-items: center; height: 30px; border-radius: 6px; font-size: 0.72rem; font-weight: 700;
  background: var(--surface-2); color: var(--muted);
}
.months .done { background: color-mix(in srgb, var(--accent) 35%, var(--surface-2)); color: var(--text); }
.months .now { background: var(--gradient); color: var(--on-accent); }
</style>
