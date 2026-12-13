<script setup lang="ts">
import { CalendarCheck, Check, ChevronLeft, ChevronRight, Dumbbell, MessageSquareText, Moon, Play } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import { estimateMinutes, useActiveProgram, usePlan } from '../composables/useActiveProgram';
import { formatClock } from '../services/format';
import { isoDate, startOfWeek, WEEKDAYS } from '../services/schedule';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
const programs = useProgramsStore();
const { active } = useActiveProgram();
onMounted(() => Promise.all([t.loadCatalog(), t.loadDashboard(), programs.load()]));

const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const gridStart = computed(() => startOfWeek(month.value));
const plan = usePlan(() => gridStart.value, () => 42);
const selected = ref(isoDate(new Date()));
const selectedDay = computed(() => plan.value.find((d) => d.date === selected.value));
const monthLabel = computed(() => month.value.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
const inMonth = (date: string) => Number(date.slice(5, 7)) - 1 === month.value.getMonth();
const trainingDays = computed(() => t.profile?.trainingDays ?? [0, 2, 4]);
const recommended = computed(() => active.value?.workouts.length ?? 3);

function shift(delta: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1);
}
async function toggleDay(d: number) {
  const days = trainingDays.value.includes(d) ? trainingDays.value.filter((x) => x !== d) : [...trainingDays.value, d].sort((a, b) => a - b);
  await t.saveProfile({ trainingDays: days });
}
const dayTitle = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const workoutLabel = (workoutId: string, fallback?: string | null) =>
  fallback ?? programs.allWorkouts.find((w) => w.key === workoutId)?.workout.name ?? 'Séance';
</script>

<template>
  <PageHeader eyebrow="Planning" title="Calendrier" subtitle="Choisis tes jours d'entraînement : les séances de ton programme s'y placent dans l'ordre." />

  <section class="card days-card">
    <div class="card-title"><CalendarCheck :size="18" /><h2>Mes jours d'entraînement</h2></div>
    <div class="weekdays">
      <button v-for="(d, i) in WEEKDAYS" :key="d" :class="{ on: trainingDays.includes(i) }" :aria-pressed="trainingDays.includes(i)" @click="toggleDay(i)">
        {{ d }}
      </button>
    </div>
    <p class="muted small">
      {{ trainingDays.length }} jour{{ trainingDays.length > 1 ? 's' : '' }} par semaine.
      <template v-if="active">« {{ active.name }} » contient {{ recommended }} séance{{ recommended > 1 ? 's' : '' }} : elles tournent dans l'ordre.</template>
    </p>
  </section>

  <section class="card cal">
    <header class="row between cal-head">
      <button class="icon-btn" aria-label="Mois précédent" @click="shift(-1)"><ChevronLeft :size="18" /></button>
      <h2 class="month">{{ monthLabel }}</h2>
      <button class="icon-btn" aria-label="Mois suivant" @click="shift(1)"><ChevronRight :size="18" /></button>
    </header>
    <div class="grid7 head7"><span v-for="d in WEEKDAYS" :key="d">{{ d }}</span></div>
    <div class="grid7">
      <button
        v-for="d in plan" :key="d.date" class="day"
        :class="{ out: !inMonth(d.date), today: d.isToday, sel: d.date === selected, done: d.done.length, planned: d.planned, training: d.trainingDay }"
        @click="selected = d.date"
      >
        <span class="n">{{ Number(d.date.slice(8)) }}</span>
        <Check v-if="d.done.length" :size="14" class="mark" />
        <span v-else-if="d.planned" class="pip" />
        <span v-if="d.planned && !d.done.length" class="lbl">{{ d.planned.name }}</span>
      </button>
    </div>
    <div class="legend small muted">
      <span><span class="pip" /> prévue</span><span><Check :size="12" /> faite</span>
    </div>
  </section>

  <section v-if="selectedDay" class="card detail">
    <p class="eyebrow">{{ dayTitle(selectedDay.date) }}</p>
    <div v-for="log in selectedDay.done" :key="log.id" class="done-log">
      <h2><Check :size="18" /> {{ workoutLabel(log.workoutId, log.workoutName) }}</h2>
      <p class="muted small">
        <template v-if="log.durationSeconds">{{ formatClock(log.durationSeconds) }} · </template>{{ log.sets.length }} séries
        <template v-if="log.rating"> · ressenti {{ log.rating }}/5</template>
        <template v-if="log.nextTime"> · prochaine fois : {{ log.nextTime }}</template>
      </p>
      <p v-if="log.comment" class="comment"><MessageSquareText :size="14" /> {{ log.comment }}</p>
    </div>
    <template v-if="selectedDay.planned && active">
      <h2>{{ selectedDay.planned.name }}</h2>
      <p class="muted small">{{ active.name }} · {{ selectedDay.planned.exercises.length }} exercices · ~{{ estimateMinutes(selectedDay.planned) }} min</p>
      <RouterLink :to="`/seance/${active.programId}/${selectedDay.planned.id}`" class="btn">
        <Play v-if="selectedDay.isToday" :size="18" /><Dumbbell v-else :size="18" /> {{ selectedDay.isToday ? 'Lancer la séance' : 'Voir la séance' }}
      </RouterLink>
    </template>
    <p v-if="!selectedDay.done.length && !selectedDay.planned" class="muted row"><Moon :size="16" /> Repos. Récupérer fait aussi partie du programme.</p>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.9rem; }
.weekdays { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.35rem; margin-bottom: 0.6rem; }
.weekdays button { height: 46px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg); color: var(--muted); font: inherit; font-weight: 700; cursor: pointer; }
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
.mark { color: var(--accent); }
.pip { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
.lbl { display: none; font-size: 0.62rem; color: var(--muted); line-height: 1.1; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (min-width: 720px) { .day { min-height: 74px; } .lbl { display: block; } .day .pip { display: none; } }
.legend { display: flex; gap: 1rem; margin-top: 0.6rem; }
.legend span { display: inline-flex; align-items: center; gap: 0.3rem; }
.detail { display: grid; gap: 0.6rem; justify-items: start; }
.done-log { display: grid; gap: 0.3rem; }
.done-log h2 { display: flex; align-items: center; gap: 0.4rem; }
.done-log h2 svg { color: var(--accent); }
.comment { display: flex; gap: 0.4rem; padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--bg); font-size: 0.9rem; }
.comment svg { color: var(--accent); flex: none; margin-top: 3px; }
</style>
