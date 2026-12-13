<script setup lang="ts">
import { CalendarCheck, CalendarDays, Check, ChevronRight, Clock, Drumstick, Flame, Moon, Play, Scale, Settings, Target } from '@lucide/vue';
import { computed, onMounted } from 'vue';
import MuscleMap from '../components/MuscleMap.vue';
import ProgramMilestoneCard from '../components/ProgramMilestoneCard.vue';
import StatTile from '../components/StatTile.vue';
import { estimateMinutes, useActiveProgram, usePlan } from '../composables/useActiveProgram';
import { WEEKDAYS, WEEKDAYS_LONG, weekday } from '../services/schedule';
import { useSessionStore } from '../stores/session';
import { useAuthStore } from '../stores/auth';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const auth = useAuthStore();
const t = useTrainingStore();
const programs = useProgramsStore();
const { active } = useActiveProgram();
const session = useSessionStore();

// Planning : 7 prochains jours (bandeau) et 14 prochains jours (séance du jour / prochaine séance).
const week = usePlan(() => new Date(), () => 7);
const upcoming = usePlan(() => new Date(), () => 14);
const todayPlan = computed(() => upcoming.value[0]);
const nextPlanned = computed(() => upcoming.value.find((d) => d.planned) ?? null);
const nextWorkout = computed(() => nextPlanned.value?.planned ?? active.value?.workouts[0] ?? null);
const heroTitle = computed(() => {
  if (todayPlan.value?.planned) return "Aujourd'hui";
  if (todayPlan.value?.done.length) return "C'est fait pour aujourd'hui";
  return "Repos aujourd'hui";
});
const nextDayLabel = computed(() => {
  const d = nextPlanned.value;
  if (!d || d.isToday) return '';
  const date = new Date(`${d.date}T12:00:00`);
  const diff = Math.round((date.getTime() - new Date().setHours(12, 0, 0, 0)) / 86400000);
  return diff === 1 ? 'demain' : WEEKDAYS_LONG[weekday(date)];
});

onMounted(async () => {
  await Promise.all([t.loadCatalog(), t.loadDashboard(), programs.load()]);
});

const firstName = computed(() => auth.user?.name.split(' ')[0] ?? '');
const todayLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const lastWeight = computed(() => t.weights.entries.at(-1)?.weightKg ?? null);
const startWeight = computed(() => t.weights.entries[0]?.weightKg ?? null);
const target = computed(() => t.profile?.targetWeightKg ?? 80);
const weightProgress = computed(() => {
  if (!lastWeight.value || !startWeight.value || target.value <= startWeight.value) return 0;
  return Math.min(100, Math.max(0, ((lastWeight.value - startWeight.value) / (target.value - startWeight.value)) * 100));
});
const month = computed(() => {
  if (!t.profile) return 1;
  const s = new Date(t.profile.programStartDate);
  const n = new Date();
  return Math.min(12, Math.max(1, (n.getFullYear() - s.getFullYear()) * 12 + n.getMonth() - s.getMonth() + 1));
});
const nextMuscles = computed(() => {
  const w = nextWorkout.value;
  if (!w) return { primary: [], secondary: [] };
  const ex = w.exercises.map((e) => t.exerciseById(e.exerciseId)).filter((e) => !!e);
  return { primary: [...new Set(ex.flatMap((e) => e.primaryMuscles))], secondary: [...new Set(ex.flatMap((e) => e.secondaryMuscles))] };
});
</script>

<template>
  <header class="hello row between">
    <div>
      <p class="eyebrow">{{ todayLabel }}</p>
      <h1>Salut {{ firstName }}</h1>
    </div>
    <RouterLink to="/reglages" class="icon-btn settings-btn" aria-label="Réglages"><Settings :size="18" /></RouterLink>
  </header>

  <ProgramMilestoneCard />

  <section v-if="active && nextWorkout" class="hero">
    <div class="hero-text">
      <span class="chip chip-accent">{{ active.custom ? 'Mon programme' : `Mois ${month} / 12` }} · {{ active.name }}</span>
      <p class="eyebrow next row">
        <Check v-if="todayPlan?.done.length && !todayPlan?.planned" :size="14" />
        <Moon v-else-if="!todayPlan?.planned" :size="14" />
        {{ heroTitle }}<template v-if="nextDayLabel"> · prochaine séance {{ nextDayLabel }}</template>
      </p>
      <h2 class="display">{{ nextWorkout.name }}</h2>
      <div class="row wrap meta">
        <span class="row"><Flame :size="16" /> {{ nextWorkout.exercises.length }} exercice{{ nextWorkout.exercises.length > 1 ? 's' : '' }}</span>
        <span class="row"><Clock :size="16" /> ~{{ estimateMinutes(nextWorkout) }} min</span>
      </div>
      <RouterLink v-if="session.active" :to="`/seance/${session.active.key}`" class="btn go"><Play :size="18" /> Reprendre la séance en cours</RouterLink>
      <RouterLink v-else :to="`/seance/${active.programId}/${nextWorkout.id}`" class="btn go">
        <Play :size="18" /> {{ todayPlan?.planned ? 'Lancer la séance' : 'Voir la séance' }}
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
  </section>

  <RouterLink to="/calendrier" class="card weekstrip" aria-label="Ouvrir le calendrier">
    <div class="row between ws-head">
      <span class="row"><CalendarDays :size="18" class="accent" /><strong class="display">Mes 7 prochains jours</strong></span>
      <span class="small link">Calendrier <ChevronRight :size="16" /></span>
    </div>
    <div class="ws-days">
      <div v-for="d in week" :key="d.date" class="ws-day" :class="{ today: d.isToday, done: d.done.length, planned: d.planned }">
        <span class="ws-name">{{ d.isToday ? 'Auj.' : WEEKDAYS[weekday(new Date(`${d.date}T12:00:00`))] }}</span>
        <span class="ws-dot"><Check v-if="d.done.length" :size="14" :stroke-width="3" /><template v-else>{{ Number(d.date.slice(8)) }}</template></span>
        <span class="ws-lbl">{{ d.done.length ? 'fait' : d.planned ? d.planned.name : '' }}</span>
      </div>
    </div>
  </RouterLink>

  <section class="tiles">
    <StatTile :icon="Scale" label="Poids" :value="lastWeight ?? '—'" unit="kg" :hint="lastWeight ? undefined : 'Ajoute ta 1re pesée'" />
    <StatTile :icon="Target" label="Objectif" :value="target" unit="kg"
      :hint="lastWeight ? `encore ${Math.max(0, target - lastWeight).toFixed(1)} kg` : undefined" />
    <StatTile :icon="CalendarCheck" label="Séances 7 j" :value="programs.sessionsThisWeek" :hint="`objectif ${t.profile?.trainingDays.length ?? 3}`" />
    <StatTile :icon="Drumstick" label="Protéines / jour" :value="Math.round((lastWeight ?? 71) * 2)" unit="g" />
  </section>

  <div class="grid grid-2">
    <section class="card">
      <div class="card-title"><Target :size="18" /><h2>Vers {{ target }} kg</h2></div>
      <div class="progress"><span :style="{ width: `${weightProgress}%` }" /></div>
      <p class="muted small gap">
        <template v-if="startWeight && lastWeight">Départ {{ startWeight }} kg · aujourd'hui {{ lastWeight }} kg</template>
        <template v-else>Pèse-toi le matin à jeun pour suivre ta courbe.</template>
      </p>
      <RouterLink to="/progression" class="link">Ajouter une pesée <ChevronRight :size="16" /></RouterLink>
    </section>
    <section class="card">
      <div class="card-title"><CalendarCheck :size="18" /><h2>Ton année</h2></div>
      <div class="months">
        <span v-for="m in 12" :key="m" :class="{ done: m < month, now: m === month }">{{ m }}</span>
      </div>
      <p class="muted small gap">Mois 1 reprise · 2 à 10 hypertrophie · 11 et 12 endurance</p>
      <RouterLink to="/programme" class="link">Voir les programmes <ChevronRight :size="16" /></RouterLink>
    </section>
  </div>
</template>

<style scoped>
.hello { margin-bottom: 1.25rem; align-items: flex-start; }
@media (min-width: 1024px) { .settings-btn { display: none; } }
.accent { color: var(--accent); }
.weekstrip { display: grid; gap: 0.75rem; margin-bottom: 1rem; color: var(--text); }
.weekstrip:hover { border-color: var(--accent); }
.ws-head .row { gap: 0.5rem; }
.ws-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.3rem; }
.ws-day { display: grid; justify-items: center; gap: 0.25rem; min-width: 0; }
.ws-name { font-size: 0.68rem; font-weight: 700; color: var(--muted); text-transform: uppercase; }
.ws-dot { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--surface-2); font-weight: 700; font-size: 0.85rem; }
.ws-day.planned .ws-dot { border: 2px solid var(--accent); }
.ws-day.done .ws-dot { background: var(--gradient); color: var(--on-accent); }
.ws-day.today .ws-name { color: var(--accent); }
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
