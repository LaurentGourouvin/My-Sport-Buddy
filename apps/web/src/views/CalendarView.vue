<script setup lang="ts">
import { CalendarCheck, Check, ChevronLeft, ChevronRight, CircleHelp, Dumbbell, Flag, MessageSquareText, Moon, Pin, Play, Trophy } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import ProgramMilestoneCard from '../components/ProgramMilestoneCard.vue';
import RecapModal from '../components/RecapModal.vue';
import { estimateMinutes, useActiveProgram, usePlan } from '../composables/useActiveProgram';
import { formatClock } from '../services/format';
import { isoDate, sessionLetter, startOfWeek, WEEKDAYS, WEEKDAYS_LONG } from '../services/schedule';
import type { Workout } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
const programs = useProgramsStore();
const { active, milestone } = useActiveProgram();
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
const showHelp = ref(false);
const weekPlan = computed(() => t.profile?.weekPlan ?? {});
const dayPlan = computed(() => t.profile?.dayPlan ?? {});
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
const programNameOf = (workoutId: string) => programs.allWorkouts.find((w) => w.key === workoutId)?.programName;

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
async function save(patch: Parameters<typeof t.saveProfile>[0]) {
  saving.value = true;
  try {
    await t.saveProfile(patch);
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
const dayTitle = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const workoutLabel = (workoutId: string, fallback?: string | null) =>
  fallback ?? programs.allWorkouts.find((w) => w.key === workoutId)?.workout.name ?? 'Séance';
</script>

<template>
  <PageHeader eyebrow="Planning" title="Calendrier" subtitle="Tes jours d'entraînement et la séance prévue chaque jour.">
    <button class="icon-btn" aria-label="Comment ça marche ?" :aria-expanded="showHelp" @click="showHelp = !showHelp"><CircleHelp :size="18" /></button>
  </PageHeader>

  <section v-if="showHelp || !programs.logs.length" class="card help">
    <h2>Comment ça marche</h2>
    <ol>
      <li><strong>Tu choisis tes jours</strong> d'entraînement juste en dessous.</li>
      <li>
        <strong>Les séances de ton programme s'y placent dans l'ordre</strong>
        <template v-if="active">({{ active.workouts.map((w, i) => `${sessionLetter(i)} = ${w.name}`).join(', ') }})</template>,
        une par jour, puis la boucle recommence.
      </li>
      <li><strong>Tu peux fixer une séance à un jour</strong> (ex. jambes le lundi) ou <strong>changer un jour précis</strong> en le touchant dans le calendrier.</li>
      <li>Ce n'est qu'un guide : si tu sautes un jour, la séance prévue glisse au jour suivant. Tu peux toujours faire n'importe quelle séance.</li>
    </ol>
  </section>

  <ProgramMilestoneCard />

  <section class="card days-card">
    <div class="card-title"><CalendarCheck :size="18" /><h2>Ma semaine type</h2></div>
    <div class="weekdays">
      <button v-for="(d, i) in WEEKDAYS" :key="d" :class="{ on: trainingDays.includes(i) }" :aria-pressed="trainingDays.includes(i)" :disabled="saving" @click="toggleDay(i)">
        {{ d }}
      </button>
    </div>
    <p class="muted small">
      {{ trainingDays.length }} jour{{ trainingDays.length > 1 ? 's' : '' }} par semaine.
      <template v-if="active">« {{ active.name }} » a {{ recommended }} séance{{ recommended > 1 ? 's' : '' }}.</template>
    </p>
    <div v-if="active && trainingDays.length" class="week-rows">
      <div v-for="d in trainingDays" :key="d" class="week-row">
        <label :for="`wd-${d}`">{{ WEEKDAYS_LONG[d] }}</label>
        <select :id="`wd-${d}`" :value="weekPlan[String(d)] ?? ''" :disabled="saving" @change="setWeekday(d, ($event.target as HTMLSelectElement).value)">
          <option value="">Dans l'ordre</option>
          <option v-for="(w, i) in active.workouts" :key="w.id" :value="keyOf(w)">{{ sessionLetter(i) }} · {{ w.name }}</option>
        </select>
      </div>
    </div>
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
      <span><span class="badge">A</span> séance prévue</span>
      <span><span class="badge fixed">A</span> choisie par toi</span>
      <span><Check :size="12" /> faite</span>
      <span v-if="milestone"><Flag :size="12" /> fin du programme</span>
    </div>
  </section>

  <section v-if="selectedDay" class="card detail">
    <p class="eyebrow">{{ dayTitle(selectedDay.date) }}</p>
    <p v-if="isEnd(selectedDay.date)" class="notice small"><Flag :size="14" /> Dernier jour de « {{ active?.name }} ».</p>
    <div v-for="log in selectedDay.done" :key="log.id" class="done-log">
      <h2><Check :size="18" /> {{ workoutLabel(log.workoutId, log.workoutName) }}</h2>
      <p class="muted small">
        <template v-if="log.durationSeconds">{{ formatClock(log.durationSeconds) }} · </template>{{ log.sets.length }} séries
        <template v-if="log.rating"> · ressenti {{ log.rating }}/5</template>
        <template v-if="log.nextTime"> · prochaine fois : {{ log.nextTime }}</template>
      </p>
      <p v-if="log.comment" class="comment"><MessageSquareText :size="14" /> {{ log.comment }}</p>
      <button v-if="log.id" class="btn btn-ghost btn-sm" @click="recapId = log.id!"><Trophy :size="16" /> Voir le récap</button>
    </div>
    <template v-if="selectedDay.planned && active">
      <span class="w-eyebrow">
        Séance {{ letterOf(selectedDay.planned) }}
        <template v-if="selectedDay.source === 'day'"> · <Pin :size="12" /> choisie pour ce jour</template>
        <template v-else-if="selectedDay.source === 'week'"> · <Pin :size="12" /> fixée chaque {{ WEEKDAYS_LONG[(new Date(`${selectedDay.date}T12:00:00`).getDay() + 6) % 7] }}</template>
        <template v-else> · dans l'ordre du programme</template>
      </span>
      <h2>{{ selectedDay.planned.name }}</h2>
      <p class="muted small">{{ active.name }} · {{ selectedDay.planned.exercises.length }} exercices · ~{{ estimateMinutes(selectedDay.planned) }} min</p>
      <RouterLink :to="`/seance/${active.programId}/${selectedDay.planned.id}`" class="btn">
        <Play v-if="selectedDay.isToday" :size="18" /><Dumbbell v-else :size="18" /> {{ selectedDay.isToday ? 'Lancer la séance' : 'Voir la séance' }}
      </RouterLink>
    </template>
    <p v-if="!selectedDay.done.length && !selectedDay.planned" class="muted row">
      <Moon :size="16" />
      <template v-if="selectedDay.isPast">Rien d'enregistré ce jour-là.</template>
      <template v-else>Repos. Récupérer fait aussi partie du programme.</template>
    </p>
    <div v-if="!selectedDay.isPast && active" class="change">
      <label for="day-change">{{ selectedDay.planned ? 'Faire une autre séance ce jour-là' : 'Ajouter une séance ce jour-là' }}</label>
      <select id="day-change" :value="selectedValue" :disabled="saving" @change="setDay(selectedDay.date, ($event.target as HTMLSelectElement).value)">
        <option value="">{{ dayPlan[selectedDay.date] ? 'Revenir au planning normal' : 'Planning normal' }}</option>
        <option v-for="(w, i) in active.workouts" :key="w.id" :value="keyOf(w)">{{ sessionLetter(i) }} · {{ w.name }}</option>
        <option value="rest">Repos ce jour-là</option>
      </select>
    </div>
  </section>

  <RecapModal
    v-if="recapId" :log-id="recapId"
    :program-name="programNameOf(selectedDay?.done.find((l) => l.id === recapId)?.workoutId ?? '')"
    @close="recapId = null"
  />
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
.badge {
  display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 3px; border-radius: 6px;
  font-size: 0.68rem; font-weight: 800; color: var(--accent); border: 1px solid var(--accent); background: transparent;
}
.badge.fixed { background: var(--gradient); color: var(--on-accent); border-color: transparent; }
.rest { color: var(--muted); }
.flag { position: absolute; top: 4px; right: 4px; color: var(--accent); }
.day.end { box-shadow: inset 0 0 0 1px var(--accent); }
.lbl { display: none; font-size: 0.62rem; color: var(--muted); line-height: 1.1; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (min-width: 720px) { .day { min-height: 74px; } .lbl { display: block; } }
.legend { display: flex; gap: 1rem; margin-top: 0.6rem; }
.legend span { display: inline-flex; align-items: center; gap: 0.3rem; }
.help h2 { margin-bottom: 0.4rem; }
.help ol { margin: 0; padding-left: 1.2rem; display: grid; gap: 0.35rem; color: var(--muted); line-height: 1.5; }
.help strong { color: var(--text); }
.week-rows { display: grid; gap: 0.4rem; margin-top: 0.75rem; }
@media (min-width: 720px) { .week-rows { grid-template-columns: 1fr 1fr; } }
.week-row { display: grid; grid-template-columns: 90px 1fr; align-items: center; gap: 0.5rem; }
.week-row label { text-transform: capitalize; font-weight: 600; margin: 0; }
.w-eyebrow { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); }
.change { display: grid; gap: 0.3rem; width: 100%; max-width: 420px; padding-top: 0.4rem; border-top: 1px solid var(--border); }
.detail { display: grid; gap: 0.6rem; justify-items: start; }
.done-log { display: grid; gap: 0.3rem; justify-items: start; }
.done-log h2 { display: flex; align-items: center; gap: 0.4rem; }
.done-log h2 svg { color: var(--accent); }
.comment { display: flex; gap: 0.4rem; padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--bg); font-size: 0.9rem; }
.comment svg { color: var(--accent); flex: none; margin-top: 3px; }
</style>
