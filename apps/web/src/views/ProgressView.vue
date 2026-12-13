<script setup lang="ts">
import {
  CalendarCheck, Clock, Dumbbell, FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling,
  ChevronRight, History, LineChart, MessageSquareText, Scale, Weight,
} from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import BarChart from '../components/BarChart.vue';
import PageHeader from '../components/PageHeader.vue';
import RecapModal from '../components/RecapModal.vue';
import StatTile from '../components/StatTile.vue';
import WeightChart from '../components/WeightChart.vue';
import { formatClock } from '../services/format';
import { addDays, isoDate, startOfWeek } from '../services/schedule';
import type { WorkoutLog } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
const programs = useProgramsStore();
const tab = ref<'sessions' | 'weight'>('sessions');
const recapId = ref<string | null>(null);
onMounted(() => Promise.all([t.loadDashboard(), t.loadCatalog(), programs.load()]));

// ---------- Séances ----------
const volumeOf = (l: WorkoutLog) => Math.round(l.sets.reduce((v, s) => v + s.weightKg * s.reps, 0));
const logs = computed(() => programs.logs);
const totalVolume = computed(() => logs.value.reduce((v, l) => v + volumeOf(l), 0));
const totalMinutes = computed(() => Math.round(logs.value.reduce((v, l) => v + (l.durationSeconds ?? 0), 0) / 60));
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
      label: from.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
      value: logs.value.filter((l) => l.date >= f && l.date <= to).length,
      highlight: i === 7,
      title: `Semaine du ${from.toLocaleDateString('fr-FR')}`,
    };
  });
});
const volumeBars = computed(() =>
  [...logs.value].slice(0, 10).reverse().map((l, i, arr) => ({
    label: new Date(`${l.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' }),
    value: volumeOf(l),
    highlight: i === arr.length - 1,
    title: `${l.workoutName ?? ''} · ${volumeOf(l).toLocaleString('fr-FR')} kg`,
  })),
);
const fmtKg = (n: number) => (n >= 10000 ? `${(n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} t` : `${n.toLocaleString('fr-FR')} kg`);
const FACES = [FaceAngry, FaceSlightlyFrowning, FaceNeutral, FaceSlightlySmiling, FaceGrinning];
const workoutName = (l: WorkoutLog) => l.workoutName ?? programs.allWorkouts.find((w) => w.key === l.workoutId)?.workout.name ?? 'Séance';
const dateLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

// ---------- Poids ----------
const date = ref(new Date().toISOString().slice(0, 10));
const weight = ref<number | null>(null);
async function add() {
  if (!weight.value) return;
  await t.addWeight(date.value, weight.value);
  weight.value = null;
}
</script>

<template>
  <PageHeader eyebrow="Suivi" title="Progression" subtitle="Tes séances, ton tonnage et ton poids, semaine après semaine." />

  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'sessions'" :class="{ on: tab === 'sessions' }" @click="tab = 'sessions'"><Dumbbell :size="16" /> Séances</button>
    <button role="tab" :aria-selected="tab === 'weight'" :class="{ on: tab === 'weight' }" @click="tab = 'weight'"><Scale :size="16" /> Poids</button>
  </div>

  <template v-if="tab === 'sessions'">
    <section class="tiles">
      <StatTile :icon="CalendarCheck" label="Séances" :value="logs.length" :hint="`${thisMonth} ce mois-ci`" />
      <StatTile :icon="Weight" label="Tonnage total" :value="fmtKg(totalVolume)" />
      <StatTile :icon="Clock" label="Temps d'entraînement" :value="`${Math.floor(totalMinutes / 60)} h ${String(totalMinutes % 60).padStart(2, '0')}`" />
      <StatTile :icon="Dumbbell" label="Séries" :value="logs.reduce((n, l) => n + l.sets.length, 0)" />
    </section>

    <div class="grid grid-2">
      <section class="card">
        <div class="card-title"><CalendarCheck :size="18" /><h2>Séances par semaine</h2></div>
        <BarChart :bars="perWeek" />
      </section>
      <section class="card">
        <div class="card-title"><Weight :size="18" /><h2>Tonnage par séance</h2></div>
        <BarChart v-if="volumeBars.length" :bars="volumeBars" unit=" kg" />
        <p v-else class="muted">Termine une séance pour voir ton tonnage.</p>
      </section>
    </div>

    <section class="card history">
      <div class="card-title"><History :size="18" /><h2>Historique</h2></div>
      <p v-if="!logs.length" class="muted">Aucune séance enregistrée pour l'instant.</p>
      <ul>
        <li v-for="l in logs" :key="l.id" class="log">
          <button class="log-head" :aria-label="`Voir le récap : ${workoutName(l)}, ${dateLabel(l.date)}`" @click="recapId = l.id ?? null">
            <span class="face" :class="{ none: !l.rating }">
              <component :is="FACES[(l.rating ?? 3) - 1]" :size="22" />
            </span>
            <div class="log-title">
              <strong>{{ workoutName(l) }}</strong>
              <span class="muted small">
                {{ dateLabel(l.date) }}<template v-if="l.durationSeconds"> · {{ formatClock(l.durationSeconds) }}</template>
                · {{ l.sets.length }} séries<template v-if="volumeOf(l)"> · {{ fmtKg(volumeOf(l)) }}</template>
              </span>
            </div>
            <ChevronRight :size="18" class="go" />
          </button>
          <span v-if="l.nextTime" class="chip chip-accent next">Prochaine fois : {{ l.nextTime }}</span>
          <p v-if="l.comment" class="comment"><MessageSquareText :size="14" /> {{ l.comment }}</p>
        </li>
      </ul>
    </section>
  </template>

  <template v-else>
    <section class="card">
      <div class="card-title"><Scale :size="18" /><h2>Nouvelle pesée</h2></div>
      <p class="muted small" style="margin-bottom: 0.75rem">Le matin, à jeun, après les toilettes. La moyenne de la semaine compte, pas le chiffre du jour.</p>
      <form class="row" @submit.prevent="add">
        <input v-model="date" type="date" aria-label="Date" />
        <input v-model.number="weight" type="number" step="0.1" inputmode="decimal" placeholder="kg" aria-label="Poids en kg" />
        <button class="btn" type="submit">Ajouter</button>
      </form>
    </section>
    <section class="card">
      <div class="card-title"><LineChart :size="18" /><h2>Moyenne par semaine</h2></div>
      <WeightChart v-if="t.weights.weekly.length > 0" :points="t.weights.weekly" :target="t.profile?.targetWeightKg ?? 80" />
      <p v-else class="muted">Pas encore de données.</p>
      <ul class="list">
        <li v-for="w in [...t.weights.weekly].reverse()" :key="w.weekStart">
          <span class="muted">Semaine du {{ new Date(w.weekStart).toLocaleDateString('fr-FR') }}</span>
          <strong>{{ w.avgKg }} kg</strong>
        </li>
      </ul>
    </section>
  </template>
  <RecapModal
    v-if="recapId" :log-id="recapId"
    :program-name="programs.allWorkouts.find((w) => w.key === logs.find((l) => l.id === recapId)?.workoutId)?.programName"
    @close="recapId = null"
  />
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.3rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
.tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: 42px; border: 0; border-radius: 10px;
  background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; }
.tabs button.on { background: var(--surface-2); color: var(--text); }
@media (min-width: 720px) { .tabs { width: 360px; } }
.tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 0.75rem; }
@media (min-width: 1024px) { .tiles { grid-template-columns: repeat(4, 1fr); } }
.history ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.log { display: grid; gap: 0.45rem; padding: 0.75rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); justify-items: start; }
.log-head { display: flex; gap: 0.7rem; align-items: center; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.log-head .go { margin-left: auto; color: var(--muted); flex: none; }
.log-head:hover .go { color: var(--accent); }
.face { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent); flex: none; }
.face.none { background: var(--surface-2); color: var(--muted); opacity: 0.6; }
.log-title { display: grid; min-width: 0; }
.next { font-size: 0.75rem; }
.comment { display: flex; gap: 0.4rem; font-size: 0.9rem; }
.comment svg { color: var(--accent); flex: none; margin-top: 3px; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.row .btn { grid-column: 1 / -1; }
@media (min-width: 768px) { .row { grid-template-columns: 1fr 1fr auto; } .row .btn { grid-column: auto; } }
.list { list-style: none; padding: 0; margin: 1rem 0 0; }
.list li { display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px solid var(--surface-2); }
</style>
