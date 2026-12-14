<script setup lang="ts">
import { CalendarCheck, Check, ChevronLeft, ChevronRight, CircleHelp, Dumbbell, Flag, MessageSquareText, Moon, Pin, Play, RotateCcw, Trophy } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '../components/PageHeader.vue';
import ProgramMilestones from '../components/ProgramMilestones.vue';
import RecapModal from '../components/RecapModal.vue';
import ScheduleEntriesEditor from '../components/ScheduleEntriesEditor.vue';
import { estimateMinutes, useFollowedPrograms, usePlan } from '../composables/useFollowedPrograms';
import { formatClock } from '../services/format';
import { formatDate } from '../i18n';
import { enumLabel } from '../services/labels';
import { isoDate, REST, sessionLetter, startOfWeek, usualEntries, WEEK, weekday, weekdayName, weekEntries, type PlannedSession } from '../services/schedule';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const { followed, main, byId, schedule } = useFollowedPrograms();
onMounted(() => Promise.all([training.loadCatalog(), training.loadDashboard(), programs.load()]));

const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const gridStart = computed(() => startOfWeek(month.value));
const plan = usePlan(() => gridStart.value, () => 42);
const selected = ref(isoDate(new Date()));
const selectedDay = computed(() => plan.value.find((d) => d.date === selected.value));
const monthLabel = computed(() => formatDate(month.value, { month: 'long', year: 'numeric' }));
const inMonth = (date: string) => Number(date.slice(5, 7)) - 1 === month.value.getMonth();
const trainingDays = computed(() => schedule.value.trainingDays);
const showHelp = ref(false);
const weekPlan = computed(() => training.profile?.weekPlan ?? {});
const dayPlan = computed(() => training.profile?.dayPlan ?? {});
/** Rang du programme parmi ceux suivis : son repère (1er, 2e, 3e). */
const rankOf = (programId: string) => Math.max(0, followed.value.findIndex((p) => p.programId === programId));
/** Programmes qui se terminent ce jour-là. */
const endingOn = (date: string) => followed.value.filter((p) => p.milestone?.endDate === date);
const hasEnd = computed(() => followed.value.some((p) => p.milestone));
const saving = ref(false);
/** Récap ouvert (id de séance). Toucher un jour où une séance a été faite l'ouvre directement. */
const recapId = ref<string | null>(null);
function pick(day: { date: string; done: { id?: string }[] }) {
  selected.value = day.date;
  if (day.done.length === 1 && day.done[0].id) recapId.value = day.done[0].id;
}

const sameEntries = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Semaine type : programmes et séances d'un jour. Plus rien ce jour-là = ce n'est plus un jour d'entraînement. */
async function setWeekday(day: number, entries: string[]) {
  const next = { ...weekPlan.value };
  delete next[String(day)];
  if (!entries.length) {
    await save({ trainingDays: trainingDays.value.filter((x) => x !== day), weekPlan: next });
    return;
  }
  if (!sameEntries(entries, weekEntries({ programs: schedule.value.programs }, day))) next[String(day)] = entries;
  await save({ weekPlan: next });
}
/** Change un jour précis : des séances, un repos, ou null pour revenir au planning normal. */
async function setDay(date: string, entries: string[] | null) {
  const next = { ...dayPlan.value };
  delete next[date];
  const usual = usualEntries(schedule.value, new Date(`${date}T12:00:00`));
  if (entries && !sameEntries(entries, usual)) next[date] = entries.length ? entries : [REST];
  await save({ dayPlan: next });
}
async function save(patch: Parameters<typeof training.saveProfile>[0]) {
  saving.value = true;
  try {
    await training.saveProfile(patch);
  } finally {
    saving.value = false;
  }
}
/** Séances du jour sélectionné telles que prévues (changement ponctuel, sinon semaine type). */
const selectedEntries = computed(() => {
  const d = selectedDay.value;
  if (!d) return [];
  const override = dayPlan.value[d.date];
  if (override?.includes(REST)) return [];
  return override ?? usualEntries(schedule.value, new Date(`${d.date}T12:00:00`));
});

function shift(delta: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1);
}
async function toggleDay(d: number) {
  const days = trainingDays.value.includes(d) ? trainingDays.value.filter((x) => x !== d) : [...trainingDays.value, d].sort((a, b) => a - b);
  await save({ trainingDays: days });
}
const dayTitle = (date: string) => formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
const weekdayOf = (date: string) => weekdayName(weekday(new Date(`${date}T12:00:00`)));
const sourceLabel = (s: PlannedSession, date: string) => {
  if (s.source === 'day') return t('calendar.pickedDay');
  if (s.source === 'week') return t('calendar.pinnedEvery', { day: weekdayOf(date) });
  return t('calendar.programOrder');
};
</script>

<template>
  <PageHeader :eyebrow="t('calendar.eyebrow')" :title="t('calendar.title')" :subtitle="t('calendar.subtitle')">
    <button class="icon-btn" :aria-label="t('calendar.helpAria')" :aria-expanded="showHelp" @click="showHelp = !showHelp"><CircleHelp :size="18" /></button>
  </PageHeader>

  <section v-if="showHelp" class="card help">
    <h2>{{ t('calendar.helpTitle') }}</h2>
    <ol>
      <li><strong>{{ t('calendar.help1.strong') }}</strong> {{ t('calendar.help1.rest') }}</li>
      <li>
        <strong>{{ t('calendar.help2.strong') }}</strong>
        <template v-if="main">({{ main.workouts.map((w, i) => `${sessionLetter(i)} = ${w.name}`).join(', ') }})</template>,
        {{ t('calendar.help2.rest') }}
      </li>
      <li><strong>{{ t('calendar.help3.strong') }}</strong> {{ t('calendar.help3.rest') }}</li>
      <li><strong>{{ t('calendar.helpPrograms.strong') }}</strong> {{ t('calendar.helpPrograms.rest') }}</li>
      <li>{{ t('calendar.help4') }}</li>
    </ol>
  </section>

  <ProgramMilestones />

  <section class="card days-card">
    <div class="card-title"><CalendarCheck :size="18" /><h2>{{ t('calendar.weekTitle') }}</h2></div>
    <div class="weekdays">
      <button v-for="i in WEEK" :key="i" :class="{ on: trainingDays.includes(i) }" :aria-pressed="trainingDays.includes(i)" :disabled="saving" @click="toggleDay(i)">
        {{ weekdayName(i, 'short').replace('.', '') }}
      </button>
    </div>
    <p class="muted small">
      {{ t('calendar.perWeek', trainingDays.length) }}
      <template v-if="followed.length > 1">{{ t('calendar.programsHint') }}</template>
      <template v-else-if="main">{{ t('calendar.programHas', { name: main.name, n: main.workouts.length }, main.workouts.length) }}</template>
    </p>
    <div v-if="followed.length && trainingDays.length" class="week-rows" :class="{ multi: followed.length > 1 }">
      <div v-for="d in trainingDays" :key="d" class="week-row">
        <span class="day-name">{{ weekdayName(d) }}</span>
        <ScheduleEntriesEditor
          :programs="followed" :entries="weekEntries(schedule, d)" :disabled="saving" :id-prefix="`wd-${d}`"
          @change="setWeekday(d, $event)"
        />
      </div>
    </div>
  </section>

  <section class="card cal">
    <header class="row between cal-head">
      <button class="icon-btn" :aria-label="t('calendar.prevMonth')" @click="shift(-1)"><ChevronLeft :size="18" /></button>
      <h2 class="month">{{ monthLabel }}</h2>
      <button class="icon-btn" :aria-label="t('calendar.nextMonth')" @click="shift(1)"><ChevronRight :size="18" /></button>
    </header>
    <div class="grid7 head7"><span v-for="i in WEEK" :key="i">{{ weekdayName(i, 'short') }}</span></div>
    <div class="grid7">
      <button
        v-for="d in plan" :key="d.date" class="day"
        :class="{ out: !inMonth(d.date), today: d.isToday, sel: d.date === selected, done: d.done.length, planned: d.planned.length, training: d.trainingDay, end: endingOn(d.date).length }"
        @click="pick(d)"
      >
        <span class="n">{{ Number(d.date.slice(8)) }}</span>
        <Check v-if="d.done.length && !d.planned.length" :size="14" class="mark" />
        <span v-else-if="d.planned.length" class="badges">
          <Check v-if="d.done.length" :size="12" class="mark" />
          <span v-for="s in d.planned" :key="s.programId" class="prog-badge" :class="[`p${rankOf(s.programId)}`, { fixed: s.source !== 'auto' }]">{{ s.letter }}</span>
        </span>
        <Moon v-else-if="d.restOverride" :size="12" class="rest" />
        <span v-if="d.planned.length" class="lbl">{{ d.planned.map((s) => s.workout.name).join(' + ') }}</span>
        <Flag v-if="endingOn(d.date).length" :size="11" class="flag" />
      </button>
    </div>
    <div class="legend small muted">
      <template v-if="followed.length > 1">
        <span v-for="(p, i) in followed" :key="p.programId" class="legend-program"><span class="prog-badge" :class="`p${i}`">A</span> {{ p.name }}</span>
      </template>
      <span v-else><span class="prog-badge">A</span> {{ t('calendar.legend.planned') }}</span>
      <span><span class="prog-badge fixed">A</span> {{ t('calendar.legend.fixed') }}</span>
      <span><Check :size="12" /> {{ t('calendar.legend.done') }}</span>
      <span v-if="hasEnd"><Flag :size="12" /> {{ t('calendar.legend.end') }}</span>
    </div>
  </section>

  <section v-if="selectedDay" class="card detail">
    <p class="eyebrow">{{ dayTitle(selectedDay.date) }}</p>
    <p v-for="p in endingOn(selectedDay.date)" :key="p.programId" class="notice small"><Flag :size="14" /> {{ t('calendar.lastDay', { name: p.name }) }}</p>
    <div v-for="log in selectedDay.done" :key="log.id" class="done-log">
      <h2><Check :size="18" /> {{ programs.logName(log) }}</h2>
      <p class="muted small">
        <template v-if="log.durationSeconds">{{ formatClock(log.durationSeconds) }} · </template>{{ t('common.setsCount', log.sets.length) }}
        <template v-if="log.rating"> · {{ t('calendar.feeling', { n: log.rating }) }}</template>
        <template v-if="log.nextTime"> · {{ t('calendar.nextTime', { v: enumLabel('nextTime', log.nextTime) }) }}</template>
      </p>
      <p v-if="log.comment" class="comment"><MessageSquareText :size="14" /> {{ log.comment }}</p>
      <button v-if="log.id" class="btn btn-ghost btn-sm" @click="recapId = log.id!"><Trophy :size="16" /> {{ t('calendar.seeRecap') }}</button>
    </div>
    <div v-for="s in selectedDay.planned" :key="s.programId" class="planned">
      <span class="w-eyebrow">
        <span class="prog-badge" :class="[`p${rankOf(s.programId)}`, { fixed: s.source !== 'auto' }]">{{ s.letter }}</span>
        {{ t('calendar.session') }} {{ s.letter }} ·
        <Pin v-if="s.source !== 'auto'" :size="12" /> {{ sourceLabel(s, selectedDay.date) }}
      </span>
      <h2>{{ s.workout.name }}</h2>
      <p class="muted small">{{ byId(s.programId)?.name }} · {{ t('common.exercisesCount', s.workout.exercises.length) }} · {{ t('common.approxMin', { n: estimateMinutes(s.workout) }) }}</p>
      <RouterLink :to="`/seance/${s.programId}/${s.workout.id}`" class="btn btn-sm">
        <Play v-if="selectedDay.isToday" :size="16" /><Dumbbell v-else :size="16" /> {{ t(selectedDay.isToday ? 'common.startSession' : 'common.viewSession') }}
      </RouterLink>
    </div>
    <p v-if="!selectedDay.done.length && !selectedDay.planned.length" class="muted row">
      <Moon :size="16" />
      {{ t(selectedDay.isPast ? 'calendar.nothing' : 'calendar.rest') }}
    </p>
    <div v-if="!selectedDay.isPast && followed.length" class="change">
      <p class="change-title">{{ t('calendar.changeDay') }}</p>
      <ScheduleEntriesEditor
        :programs="followed" :entries="selectedEntries" :disabled="saving" id-prefix="day-change"
        @change="setDay(selectedDay.date, $event)"
      />
      <div class="row wrap change-actions">
        <button v-if="selectedEntries.length" class="btn btn-ghost btn-sm" :disabled="saving" @click="setDay(selectedDay.date, [])"><Moon :size="16" /> {{ t('calendar.restDay') }}</button>
        <button v-if="dayPlan[selectedDay.date]" class="btn btn-ghost btn-sm" :disabled="saving" @click="setDay(selectedDay.date, null)"><RotateCcw :size="16" /> {{ t('calendar.backToNormal') }}</button>
      </div>
    </div>
  </section>

  <RecapModal
    v-if="recapId" :log-id="recapId"
    :program-name="programs.programNameOf(selectedDay?.done.find((l) => l.id === recapId)?.workoutId ?? '')"
    @close="recapId = null"
  />
</template>

<style scoped>
.card { margin-bottom: 0.9rem; }
.weekdays { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.3rem; margin-bottom: 0.6rem; }
.weekdays button { min-width: 0; padding: 0; text-transform: capitalize; height: 46px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg); color: var(--muted); font: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
.weekdays button.on { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
.cal-head { margin-bottom: 0.75rem; }
.month { text-transform: capitalize; }
.grid7 { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.head7 span { text-align: center; font-size: 0.7rem; font-weight: 700; color: var(--muted); text-transform: uppercase; padding-bottom: 0.3rem; }
.day {
  position: relative; display: grid; align-content: start; justify-items: center; gap: 2px; min-height: 52px; padding: 0.35rem 0.15rem;
  border-radius: 10px; border: 1px solid transparent; background: var(--bg); color: var(--text); font: inherit; cursor: pointer; overflow: hidden;
}
.day.out { opacity: 0.35; }
.day.today { border-color: var(--accent); }
.day.sel { background: color-mix(in srgb, var(--accent) 16%, var(--bg)); }
.day.done { background: color-mix(in srgb, var(--accent) 28%, var(--bg)); }
.n { font-weight: 700; font-size: 0.85rem; }
.mark { color: var(--accent-text); }
.badges { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px; }
.day .prog-badge { min-width: 15px; height: 16px; padding: 0 2px; font-size: 0.62rem; border-radius: 5px; }
@media (min-width: 720px) { .day .prog-badge { min-width: 18px; height: 18px; font-size: 0.68rem; } }
.rest { color: var(--muted); }
.flag { position: absolute; top: 4px; right: 4px; color: var(--accent-text); }
.day.end { box-shadow: inset 0 0 0 1px var(--accent); }
.lbl { display: none; font-size: 0.62rem; color: var(--muted); line-height: 1.1; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (min-width: 720px) { .day { min-height: 74px; } .lbl { display: block; } }
.legend { display: flex; flex-wrap: wrap; gap: 0.45rem 1rem; margin-top: 0.75rem; }
.legend > span { display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap; }
.help h2 { margin-bottom: 0.4rem; }
.help ol { margin: 0; padding-left: 1.2rem; display: grid; gap: 0.35rem; color: var(--muted); line-height: 1.5; }
.help strong { color: var(--text); }
.week-rows { display: grid; gap: 0.4rem; margin-top: 0.75rem; }
@media (min-width: 720px) { .week-rows { grid-template-columns: 1fr 1fr; } }
.week-row { display: grid; grid-template-columns: 90px minmax(0, 1fr); align-items: center; gap: 0.5rem; }
.week-rows.multi { gap: 0.6rem; }
.week-rows.multi .week-row { grid-template-columns: minmax(0, 1fr); align-items: start; gap: 0.35rem; padding: 0.6rem 0.7rem; border-radius: 12px; background: var(--bg); }
.day-name { text-transform: capitalize; font-weight: 600; }
.legend-program { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.planned { display: grid; gap: 0.3rem; justify-items: start; width: 100%; }
.planned + .planned { padding-top: 0.6rem; border-top: 1px solid var(--border); }
.change-title { margin: 0; font-weight: 600; }
.change-actions { gap: 0.4rem; }
.w-eyebrow { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent-text); }
.change { display: grid; gap: 0.3rem; width: 100%; max-width: 420px; padding-top: 0.4rem; border-top: 1px solid var(--border); }
.detail { display: grid; gap: 0.6rem; justify-items: start; }
.done-log { display: grid; gap: 0.3rem; justify-items: start; }
.done-log h2 { display: flex; align-items: center; gap: 0.4rem; }
.done-log h2 svg { color: var(--accent-text); }
.comment { display: flex; gap: 0.4rem; padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--bg); font-size: 0.9rem; }
.comment svg { color: var(--accent-text); flex: none; margin-top: 3px; }
</style>
