<script setup lang="ts">
import DecimalInput from '../components/DecimalInput.vue';
import { Award, CalendarCheck, CircleCheckBig, PersonStanding, ChevronLeft, ChevronRight, Clock, Dumbbell, History, LineChart, MessageSquareText, Scale, Weight } from '@lucide/vue';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BarChart from '../components/BarChart.vue';
import BodyPanel from '../components/body/BodyPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import RecapModal from '../components/RecapModal.vue';
import StatTile from '../components/StatTile.vue';
import TrophiesPanel from '../components/TrophiesPanel.vue';
import { useRoute } from 'vue-router';
import WeightChart from '../components/WeightChart.vue';
import { formatDate, formatNumber } from '../i18n';
import { RATING_ICONS } from '../services/feedback';
import { formatClock } from '../services/format';
import { enumLabel } from '../services/labels';
import { addDays, isoDate, startOfWeek } from '../services/schedule';
import type { HistoryPage, WorkoutLog } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const { t } = useI18n();
const training = useTrainingStore();
const programs = useProgramsStore();
const route = useRoute();
type Tab = 'sessions' | 'trophies' | 'weight' | 'body';
/** Onglet ouvert par lien direct (?onglet=trophees|corps). */
const TAB_QUERY: Record<string, Tab> = { trophees: 'trophies', corps: 'body' };
const tab = ref<Tab>(TAB_QUERY[String(route.query.onglet)] ?? 'sessions');
const logMonths = computed(() => [...new Set(programs.logs.map((l) => l.date.slice(0, 7)))]);
const recapLog = ref<WorkoutLog | null>(null);
onMounted(() => Promise.all([training.loadDashboard(), training.loadCatalog(), programs.load(), loadHistory(null)]));

// ---------- Séances ----------
const volumeOf = (l: WorkoutLog) => Math.round(l.sets.reduce((v, s) => v + s.weightKg * s.reps, 0));
const logs = computed(() => programs.logs);
const totalVolume = computed(() => logs.value.reduce((v, l) => v + volumeOf(l), 0));
const totalSeconds = computed(() => logs.value.reduce((v, l) => v + (l.durationSeconds ?? 0), 0));
const thisMonth = computed(() => {
  const prefix = isoDate(new Date()).slice(0, 7);
  return logs.value.filter((l) => l.date.startsWith(prefix)).length;
});
const perWeek = computed(() => {
  const monday = startOfWeek(new Date());
  return Array.from({ length: 8 }, (_, i) => {
    const from = addDays(monday, -7 * (7 - i));
    const to = isoDate(addDays(from, 6));
    const f = isoDate(from);
    return {
      label: formatDate(from, { day: 'numeric', month: 'short' }),
      value: logs.value.filter((l) => l.date >= f && l.date <= to).length,
      highlight: i === 7,
      title: t('progress.weekOf', { date: formatDate(from) }),
    };
  });
});
const volumeBars = computed(() =>
  [...logs.value].slice(0, 10).reverse().map((l, i, arr) => ({
    label: formatDate(l.date, { day: 'numeric', month: 'numeric' }),
    value: volumeOf(l),
    highlight: i === arr.length - 1,
    title: `${programs.logName(l)} · ${fmtKg(volumeOf(l))}`,
  })),
);
function fmtKg(n: number) {
  return n >= 10000 ? t('progress.tons', { n: formatNumber(n / 1000) }) : t('common.kg', { n: formatNumber(n, 0) });
}
const dateLabel = (d: string) => formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
function hoursLabel(seconds: number) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t('common.min', { n: minutes });
  return t('progress.hours', { h: Math.floor(minutes / 60), m: String(minutes % 60).padStart(2, '0') });
}

// ---------- Historique : un mois à la fois, par semaine, paginé par l'API ----------
const history = ref<HistoryPage | null>(null);
const month = ref<string | null>(null);
async function loadHistory(m: string | null, page = 1) {
  history.value = await programs.history(m, page);
  month.value = history.value.month;
}
const monthLabel = (m: string) => formatDate(`${m}-01`, { month: 'long', year: 'numeric' });
const historyEl = ref<HTMLElement | null>(null);
async function goToPage(page: number) {
  await loadHistory(month.value, page);
  historyEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// Une nouvelle séance (ou un retour de séance) rafraîchit la page affichée.
watch(() => programs.logs, () => history.value && loadHistory(month.value, history.value.page));

// ---------- Poids ----------
// Date locale (pas UTC) : juste après minuit, la pesée tombe bien sur le jour du téléphone.
const date = ref(isoDate(new Date()));
const weight = ref<number | null>(null);
const saving = ref(false);
/** Retour visible après l'envoi : confirmation (poids, date) ou erreur. */
const weightStatus = ref<{ ok: boolean; text: string } | null>(null);
async function add() {
  if (!weight.value || saving.value) return;
  saving.value = true;
  weightStatus.value = null;
  try {
    await training.addWeight(date.value, weight.value);
    weightStatus.value = { ok: true, text: t('progress.weightSaved', { kg: formatNumber(weight.value), date: formatDate(date.value, { weekday: 'long', day: 'numeric', month: 'long' }) }) };
    weight.value = null;
  } catch {
    weightStatus.value = { ok: false, text: t('common.errSave') };
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <PageHeader :eyebrow="t('progress.eyebrow')" :title="t('progress.title')" :subtitle="t('progress.subtitle')" />

  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'sessions'" :class="{ on: tab === 'sessions' }" @click="tab = 'sessions'"><Dumbbell :size="16" /> {{ t('progress.tab.sessions') }}</button>
    <button role="tab" :aria-selected="tab === 'trophies'" :class="{ on: tab === 'trophies' }" @click="tab = 'trophies'"><Award :size="16" /> {{ t('progress.tab.trophies') }}</button>
    <button role="tab" :aria-selected="tab === 'weight'" :class="{ on: tab === 'weight' }" @click="tab = 'weight'"><Scale :size="16" /> {{ t('progress.tab.weight') }}</button>
    <button role="tab" :aria-selected="tab === 'body'" :class="{ on: tab === 'body' }" @click="tab = 'body'"><PersonStanding :size="16" /> {{ t('progress.tab.body') }}</button>
  </div>

  <TrophiesPanel v-if="tab === 'trophies'" :months="logMonths" />
  <BodyPanel v-else-if="tab === 'body'" />

  <template v-if="tab === 'sessions'">
    <section class="tiles">
      <StatTile :icon="CalendarCheck" :label="t('progress.sessions')" :value="logs.length" :hint="t('progress.thisMonth', { n: thisMonth })" />
      <StatTile :icon="Weight" :label="t('progress.totalVolume')" :value="fmtKg(totalVolume)" />
      <StatTile :icon="Clock" :label="t('progress.trainingTime')" :value="hoursLabel(totalSeconds)" />
      <StatTile :icon="Dumbbell" :label="t('progress.sets')" :value="logs.reduce((n, l) => n + l.sets.length, 0)" />
    </section>

    <div class="grid grid-2">
      <section class="card">
        <div class="card-title"><CalendarCheck :size="18" /><h2>{{ t('progress.perWeek') }}</h2></div>
        <BarChart :bars="perWeek" />
      </section>
      <section class="card">
        <div class="card-title"><Weight :size="18" /><h2>{{ t('progress.volumePerSession') }}</h2></div>
        <BarChart v-if="volumeBars.length" :bars="volumeBars" unit=" kg" />
        <p v-else class="muted">{{ t('progress.volumeEmpty') }}</p>
      </section>
    </div>

    <section ref="historyEl" class="card history">
      <div class="card-title history-title">
        <History :size="18" /><h2>{{ t('progress.history') }}</h2>
        <select
          v-if="history?.months.length" :value="month" class="month" :aria-label="t('progress.month')"
          @change="loadHistory(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="m in history.months" :key="m.month" :value="m.month">
            {{ monthLabel(m.month) }} · {{ t('common.sessionsCount', m.sessions) }}
          </option>
        </select>
      </div>
      <p v-if="history && !history.total" class="muted">{{ t('progress.historyEmpty') }}</p>
      <section v-for="w in history?.weeks ?? []" :key="w.weekStart" class="week" :aria-label="t('progress.weekOf', { date: formatDate(w.weekStart) })">
        <header class="week-head">
          <strong>{{ t('progress.weekOf', { date: formatDate(w.weekStart, { day: 'numeric', month: 'long' }) }) }}</strong>
          <span class="muted small">
            {{ t('common.sessionsCount', w.sessions) }}<template v-if="w.volumeKg"> · {{ fmtKg(w.volumeKg) }}</template>
            <template v-if="w.durationSeconds"> · {{ hoursLabel(w.durationSeconds) }}</template>
          </span>
        </header>
        <ul>
          <li v-for="l in w.logs" :key="l.id" class="log">
            <button class="log-head" :aria-label="t('progress.seeRecap', { name: programs.logName(l), date: dateLabel(l.date) })" @click="recapLog = l">
              <span class="face" :class="{ none: !l.rating }">
                <component :is="RATING_ICONS[l.rating ?? 3]" :size="22" />
              </span>
              <div class="log-title">
                <strong>{{ programs.logName(l) }}</strong>
                <span class="muted small">
                  {{ dateLabel(l.date) }}<template v-if="l.durationSeconds"> · {{ formatClock(l.durationSeconds) }}</template>
                  · {{ t('common.setsCount', l.sets.length) }}<template v-if="volumeOf(l)"> · {{ fmtKg(volumeOf(l)) }}</template>
                </span>
              </div>
              <ChevronRight :size="18" class="go" />
            </button>
            <span v-if="l.nextTime" class="chip chip-accent next">{{ t('progress.nextTime', { v: enumLabel('nextTime', l.nextTime) }) }}</span>
            <p v-if="l.comment" class="comment"><MessageSquareText :size="14" /> {{ l.comment }}</p>
          </li>
        </ul>
      </section>
      <nav v-if="history && history.pageCount > 1" class="pager" :aria-label="t('progress.history')">
        <button class="btn btn-ghost" :disabled="history.page <= 1" :aria-label="t('progress.prevPage')" @click="goToPage(history.page - 1)">
          <ChevronLeft :size="18" />
        </button>
        <span class="muted small" aria-live="polite">{{ t('progress.pageOf', { page: history.page, count: history.pageCount }) }}</span>
        <button class="btn btn-ghost" :disabled="history.page >= history.pageCount" :aria-label="t('progress.nextPage')" @click="goToPage(history.page + 1)">
          <ChevronRight :size="18" />
        </button>
      </nav>
    </section>
  </template>

  <template v-else-if="tab === 'weight'">
    <section class="card">
      <div class="card-title"><Scale :size="18" /><h2>{{ t('progress.newWeight') }}</h2></div>
      <p class="muted small" style="margin-bottom: 0.75rem">{{ t('progress.weightTip') }}</p>
      <form class="row" @submit.prevent="add">
        <input v-model="date" type="date" :aria-label="t('progress.date')" />
        <DecimalInput v-model="weight" placeholder="kg" :aria-label="t('progress.weightKg')" />
        <button class="btn" type="submit" :disabled="saving">{{ t('progress.add') }}</button>
      </form>
      <output v-if="weightStatus?.ok" class="notice small weight-status"><CircleCheckBig :size="16" /> {{ weightStatus.text }}</output>
      <p v-else-if="weightStatus" class="notice small weight-status" role="alert">{{ weightStatus.text }}</p>
    </section>
    <section class="card">
      <div class="card-title"><LineChart :size="18" /><h2>{{ t('progress.weeklyAvg') }}</h2></div>
      <WeightChart v-if="training.weights.weekly.length > 0" :points="training.weights.weekly" :target="training.profile?.targetWeightKg ?? 80" />
      <p v-else class="muted">{{ t('progress.noData') }}</p>
      <ul class="list">
        <li v-for="w in [...training.weights.weekly].reverse()" :key="w.weekStart">
          <span class="muted">{{ t('progress.weekOf', { date: formatDate(w.weekStart) }) }}</span>
          <strong>{{ t('common.kg', { n: formatNumber(w.avgKg) }) }}</strong>
        </li>
      </ul>
    </section>
  </template>
  <RecapModal
    v-if="recapLog?.id" :log-id="recapLog.id"
    :program-name="programs.programNameOf(recapLog.workoutId)"
    @close="recapLog = null"
  />
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.weight-status { margin-top: 0.75rem; }
.tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.3rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
.tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: 42px; border: 0; border-radius: 10px;
  background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; }
.tabs button.on { background: var(--surface-2); color: var(--text); }
/* Téléphone : icône au-dessus du libellé, pour que les 4 onglets tiennent en 360 px. */
@media (max-width: 479px) { .tabs button { flex-direction: column; gap: 0.15rem; min-height: 52px; font-size: 0.78rem; } }
@media (min-width: 720px) { .tabs { width: 600px; } }
.tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 0.75rem; }
@media (min-width: 1024px) { .tiles { grid-template-columns: repeat(4, 1fr); } }
.history-title { flex-wrap: wrap; }
.month { margin-left: auto; width: auto; max-width: 100%; }
.week + .week { margin-top: 1rem; }
.week-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.25rem 0.75rem;
  padding-bottom: 0.4rem; margin-bottom: 0.5rem; border-bottom: 1px solid var(--surface-2); }
.history ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.pager { display: flex; justify-content: center; align-items: center; gap: 0.75rem; margin-top: 1rem; }
.log { display: grid; gap: 0.45rem; padding: 0.75rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); justify-items: start; }
.log-head { display: flex; gap: 0.7rem; align-items: center; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.log-head .go { margin-left: auto; color: var(--muted); flex: none; }
.log-head:hover .go { color: var(--accent-text); }
.face { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent-text); flex: none; }
.face.none { background: var(--surface-2); color: var(--muted); opacity: 0.6; }
.log-title { display: grid; min-width: 0; }
.next { font-size: 0.75rem; }
.comment { display: flex; gap: 0.4rem; font-size: 0.9rem; }
.comment svg { color: var(--accent-text); flex: none; margin-top: 3px; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.row .btn { grid-column: 1 / -1; }
@media (min-width: 768px) { .row { grid-template-columns: 1fr 1fr auto; } .row .btn { grid-column: auto; } }
.list { list-style: none; padding: 0; margin: 1rem 0 0; }
.list li { display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px solid var(--surface-2); }
</style>
