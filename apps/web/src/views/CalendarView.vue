<script setup lang="ts">
import { CalendarCheck, Check, ChevronLeft, ChevronRight, CircleHelp, Dumbbell, Flag, MessageSquareText, Moon, Pin, Play, Trophy } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '../components/PageHeader.vue';
import ProgramMilestoneCard from '../components/ProgramMilestoneCard.vue';
import RecapModal from '../components/RecapModal.vue';
import { estimateMinutes, useActiveProgram, usePlan } from '../composables/useActiveProgram';
import { formatClock } from '../services/format';
import { formatDate } from '../i18n';
import { enumLabel } from '../services/labels';
import { isoDate, sessionLetter, startOfWeek, WEEK, weekday, weekdayName } from '../services/schedule';
import type { Workout } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const { active, milestone } = useActiveProgram();
onMounted(() => Promise.all([training.loadCatalog(), training.loadDashboard(), programs.load()]));

const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const gridStart = computed(() => startOfWeek(month.value));
const plan = usePlan(() => gridStart.value, () => 42);
const selected = ref(isoDate(new Date()));
const selectedDay = computed(() => plan.value.find((d) => d.date === selected.value));
const monthLabel = computed(() => formatDate(month.value, { month: 'long', year: 'numeric' }));
const inMonth = (date: string) => Number(date.slice(5, 7)) - 1 === month.value.getMonth();
const trainingDays = computed(() => training.profile?.trainingDays ?? [0, 2, 4]);
const recommended = computed(() => active.value?.workouts.length ?? 3);
const showHelp = ref(false);
const weekPlan = computed(() => training.profile?.weekPlan ?? {});
const dayPlan = computed(() => training.profile?.dayPlan ?? {});
const keyOf = (w: Workout) => `${active.value?.programId}/${w.id}`;
const letterOf = (w: Workout) => sessionLetter(active.value?.workouts.findIndex((x) => x.id === w.id) ?? 0);
const isEnd = (date: string) => milestone.value?.endDate === date;
const saving = ref(false);
/** Récap ouvert (id de séance). Toucher un jour où une séance a été faite l'ouvre directement. */
const recapId = ref<string | null>(null);
function pick(day: { date: string; done: { id?: string }[] }) {
  selected.value = day.date;
  if (day.done.length === 1 && day.done[0].id) recapId.value = day.done[0].id;
}

/** Semaine type : fixe une séance à un jour de la semaine ('' = dans l'ordre). */
async function setWeekday(day: number, key: string) {
  const next = { ...weekPlan.value };
  if (key) next[String(day)] = key;
  else delete next[String(day)];
  await save({ weekPlan: next });
}
/** Change un jour précis : une séance, 'rest', ou '' pour revenir au planning normal. */
async function setDay(date: string, value: string) {
  const next = { ...dayPlan.value };
  if (value) next[date] = value;
  else delete next[date];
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
const selectedValue = computed(() => {
  const d = selectedDay.value;
  if (!d) return '';
  return dayPlan.value[d.date] ?? '';
});

function shift(delta: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1);
}
async function toggleDay(d: number) {
  const days = trainingDays.value.includes(d) ? trainingDays.value.filter((x) => x !== d) : [...trainingDays.value, d].sort((a, b) => a - b);
  const wp = { ...weekPlan.value };
  if (!days.includes(d)) delete wp[String(d)];
  await save({ trainingDays: days, weekPlan: wp });
}
const dayTitle = (date: string) => formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
const weekdayOf = (date: string) => weekdayName(weekday(new Date(`${date}T12:00:00`)));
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
        <template v-if="active">({{ active.workouts.map((w, i) => `${sessionLetter(i)} = ${w.name}`).join(', ') }})</template>,
        {{ t('calendar.help2.rest') }}
      </li>
      <li><strong>{{ t('calendar.help3.strong') }}</strong> {{ t('calendar.help3.rest') }}</li>
      <li>{{ t('calendar.help4') }}</li>
    </ol>
  </section>

  <ProgramMilestoneCard />

  <section class="card days-card">
    <div class="card-title"><CalendarCheck :size="18" /><h2>{{ t('calendar.weekTitle') }}</h2></div>
    <div class="weekdays">
      <button v-for="i in WEEK" :key="i" :class="{ on: trainingDays.includes(i) }" :aria-pressed="trainingDays.includes(i)" :disabled="saving" @click="toggleDay(i)">
        {{ weekdayName(i, 'short').replace('.', '') }}
      </button>
    </div>
    <p class="muted small">
      {{ t('calendar.perWeek', trainingDays.length) }}
      <template v-if="active">{{ t('calendar.programHas', { name: active.name, n: recommended }, recommended) }}</template>
    </p>
    <div v-if="active && trainingDays.length" class="week-rows">
      <div v-for="d in trainingDays" :key="d" class="week-row">
        <label :for="`wd-${d}`">{{ weekdayName(d) }}</label>
        <select :id="`wd-${d}`" :value="weekPlan[String(d)] ?? ''" :disabled="saving" @change="setWeekday(d, ($event.target as HTMLSelectElement).value)">
          <option value="">{{ t('calendar.inOrder') }}</option>
          <option v-for="(w, i) in active.workouts" :key="w.id" :value="keyOf(w)">{{ sessionLetter(i) }} · {{ w.name }}</option>
        </select>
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
        :class="{ out: !inMonth(d.date), today: d.isToday, sel: d.date === selected, done: d.done.length, planned: d.planned, training: d.trainingDay, end: isEnd(d.date) }"
        @click="pick(d)"
      >
        <span class="n">{{ Number(d.date.slice(8)) }}</span>
        <Check v-if="d.done.length" :size="14" class="mark" />
        <span v-else-if="d.planned" class="badge" :class="{ fixed: d.source !== 'auto' }">{{ letterOf(d.planned) }}</span>
        <Moon v-else-if="d.restOverride" :size="12" class="rest" />
        <span v-if="d.planned && !d.done.length" class="lbl">{{ d.planned.name }}</span>
        <Flag v-if="isEnd(d.date)" :size="11" class="flag" />
      </button>
    </div>
    <div class="legend small muted">
      <span><span class="badge">A</span> {{ t('calendar.legend.planned') }}</span>
      <span><span class="badge fixed">A</span> {{ t('calendar.legend.fixed') }}</span>
      <span><Check :size="12" /> {{ t('calendar.legend.done') }}</span>
      <span v-if="milestone"><Flag :size="12" /> {{ t('calendar.legend.end') }}</span>
    </div>
  </section>

  <section v-if="selectedDay" class="card detail">
    <p class="eyebrow">{{ dayTitle(selectedDay.date) }}</p>
    <p v-if="isEnd(selectedDay.date)" class="notice small"><Flag :size="14" /> {{ t('calendar.lastDay', { name: active?.name }) }}</p>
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
    <template v-if="selectedDay.planned && active">
      <span class="w-eyebrow">
        {{ t('calendar.session') }} {{ letterOf(selectedDay.planned) }}
        <template v-if="selectedDay.source === 'day'"> · <Pin :size="12" /> {{ t('calendar.pickedDay') }}</template>
        <template v-else-if="selectedDay.source === 'week'"> · <Pin :size="12" /> {{ t('calendar.pinnedEvery', { day: weekdayOf(selectedDay.date) }) }}</template>
        <template v-else> · {{ t('calendar.programOrder') }}</template>
      </span>
      <h2>{{ selectedDay.planned.name }}</h2>
      <p class="muted small">{{ active.name }} · {{ t('common.exercisesCount', selectedDay.planned.exercises.length) }} · {{ t('common.approxMin', { n: estimateMinutes(selectedDay.planned) }) }}</p>
      <RouterLink :to="`/seance/${active.programId}/${selectedDay.planned.id}`" class="btn">
        <Play v-if="selectedDay.isToday" :size="18" /><Dumbbell v-else :size="18" /> {{ t(selectedDay.isToday ? 'common.startSession' : 'common.viewSession') }}
      </RouterLink>
    </template>
    <p v-if="!selectedDay.done.length && !selectedDay.planned" class="muted row">
      <Moon :size="16" />
      {{ t(selectedDay.isPast ? 'calendar.nothing' : 'calendar.rest') }}
    </p>
    <div v-if="!selectedDay.isPast && active" class="change">
      <label for="day-change">{{ t(selectedDay.planned ? 'calendar.otherSession' : 'calendar.addSession') }}</label>
      <select id="day-change" :value="selectedValue" :disabled="saving" @change="setDay(selectedDay.date, ($event.target as HTMLSelectElement).value)">
        <option value="">{{ t(dayPlan[selectedDay.date] ? 'calendar.backToNormal' : 'calendar.normal') }}</option>
        <option v-for="(w, i) in active.workouts" :key="w.id" :value="keyOf(w)">{{ sessionLetter(i) }} · {{ w.name }}</option>
        <option value="rest">{{ t('calendar.restDay') }}</option>
      </select>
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
.badge {
  display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 3px; border-radius: 6px;
  font-size: 0.68rem; font-weight: 800; color: var(--accent-text); border: 1px solid var(--accent); background: transparent;
}
.badge.fixed { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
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
.week-row { display: grid; grid-template-columns: 90px 1fr; align-items: center; gap: 0.5rem; }
.week-row label { text-transform: capitalize; font-weight: 600; margin: 0; }
.w-eyebrow { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent-text); }
.change { display: grid; gap: 0.3rem; width: 100%; max-width: 420px; padding-top: 0.4rem; border-top: 1px solid var(--border); }
.detail { display: grid; gap: 0.6rem; justify-items: start; }
.done-log { display: grid; gap: 0.3rem; justify-items: start; }
.done-log h2 { display: flex; align-items: center; gap: 0.4rem; }
.done-log h2 svg { color: var(--accent-text); }
.comment { display: flex; gap: 0.4rem; padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--bg); font-size: 0.9rem; }
.comment svg { color: var(--accent-text); flex: none; margin-top: 3px; }
</style>
