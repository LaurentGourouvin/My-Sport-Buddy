<script setup lang="ts">
import {
  Car, Clock, Dumbbell, FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling, ListChecks, Medal,
  MessageSquareText, Motorbike, PawPrint, PersonStanding, Piano, Quote, Repeat, Trophy, WashingMachine, Weight,
} from '@lucide/vue';
import { computed } from 'vue';
import { durationHeadline, formatDuration } from '../services/format';
import type { WorkoutRecap } from '../services/types';
import { useTrainingStore } from '../stores/training';

/** Récap complet d'une séance : utilisé en fin de séance et depuis le calendrier. */
const props = defineProps<{ recap: WorkoutRecap; programName?: string; showFeedback?: boolean; animate?: boolean }>();
const t = useTrainingStore();

const s = computed(() => props.recap.summary);
const log = computed(() => props.recap.log);
const ICONS: Record<string, unknown> = { elephant: PawPrint, car: Car, piano: Piano, motorbike: Motorbike, sumo: PersonStanding, 'washing-machine': WashingMachine };
const RATING_ICONS: Record<number, { icon: unknown; label: string }> = {
  1: { icon: FaceAngry, label: 'Dur' }, 2: { icon: FaceSlightlyFrowning, label: 'Bof' }, 3: { icon: FaceNeutral, label: 'Correct' },
  4: { icon: FaceSlightlySmiling, label: 'Bien' }, 5: { icon: FaceGrinning, label: 'Top' },
};
const fmt = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
/** On met en avant l'équivalence la plus « parlante » (au moins 1 objet, la plus grosse). */
const headline = computed(() => s.value.comparisons.find((c) => c.count >= 1) ?? s.value.comparisons[0]);
const title = computed(() => durationHeadline(log.value.durationSeconds, log.value.id ?? log.value.date) ?? 'Séance terminée !');
const dateLabel = computed(() => new Date(`${log.value.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
const prIds = computed(() => new Set(s.value.personalRecords.map((p) => p.exerciseId)));

/** Exercices dans l'ordre de la séance, avec leurs séries. */
const exercises = computed(() => {
  const groups = new Map<string, { exerciseId: string; sets: { reps: number; weightKg: number }[] }>();
  for (const set of [...log.value.sets].sort((a, b) => a.setIndex - b.setIndex)) {
    if (!groups.has(set.exerciseId)) groups.set(set.exerciseId, { exerciseId: set.exerciseId, sets: [] });
    groups.get(set.exerciseId)!.sets.push(set);
  }
  // Conserver l'ordre d'apparition dans le log (ordre de la séance).
  const order = [...new Set(log.value.sets.map((x) => x.exerciseId))];
  return order.map((id) => groups.get(id)!);
});
const setLabel = (set: { reps: number; weightKg: number }) => (set.weightKg ? `${fmt(set.weightKg)} kg × ${set.reps}` : `${set.reps}`);
</script>

<template>
  <div class="recap">
    <header class="hero">
      <span class="trophy" :class="{ animate }"><Trophy :size="38" /></span>
      <p class="eyebrow">{{ programName ? `${programName} · ` : '' }}{{ dateLabel }}</p>
      <h1>{{ title }}</h1>
      <p class="muted">{{ log.workoutName ?? 'Séance' }}</p>
    </header>

    <blockquote v-if="recap.encouragement" class="cheer">
      <Quote :size="20" aria-hidden="true" />
      <p>{{ recap.encouragement }}</p>
    </blockquote>

    <section class="stats">
      <div class="stat"><Clock :size="18" /><strong>{{ log.durationSeconds ? formatDuration(log.durationSeconds) : '—' }}</strong><span>durée</span></div>
      <div class="stat"><Weight :size="18" /><strong>{{ fmt(s.volumeKg) }} kg</strong><span>soulevés au total</span></div>
      <div class="stat"><Dumbbell :size="18" /><strong>{{ s.sets }}</strong><span>séries</span></div>
      <div class="stat"><Repeat :size="18" /><strong>{{ s.reps }}</strong><span>répétitions</span></div>
    </section>

    <section v-if="headline" class="card equiv">
      <p class="eyebrow">Tu as soulevé l'équivalent de…</p>
      <div class="big-equiv">
        <component :is="ICONS[headline.id]" :size="44" />
        <span><strong>{{ fmt(headline.count) }}</strong> {{ headline.label }}</span>
      </div>
      <div class="row wrap others">
        <span v-for="c in s.comparisons.filter((x) => x.id !== headline!.id)" :key="c.id" class="chip">
          <component :is="ICONS[c.id]" :size="14" /> {{ fmt(c.count) }} {{ c.label }}
        </span>
      </div>
    </section>

    <section v-if="s.personalRecords.length" class="card">
      <div class="card-title"><Medal :size="18" /><h2>Records battus</h2></div>
      <ul class="prs">
        <li v-for="pr in s.personalRecords" :key="pr.exerciseId">
          <span>{{ t.exerciseById(pr.exerciseId)?.name ?? pr.exerciseId }}</span>
          <strong>{{ fmt(pr.weightKg) }} kg</strong>
          <span v-if="pr.previousKg" class="muted small">avant {{ fmt(pr.previousKg) }} kg</span>
          <span v-else class="muted small">première fois</span>
        </li>
      </ul>
    </section>

    <section v-if="exercises.length" class="card">
      <div class="card-title"><ListChecks :size="18" /><h2>Exercices</h2></div>
      <ul class="exos">
        <li v-for="e in exercises" :key="e.exerciseId">
          <div class="exo-head">
            <RouterLink :to="`/exercices/${e.exerciseId}`">{{ t.exerciseById(e.exerciseId)?.name ?? e.exerciseId }}</RouterLink>
            <Medal v-if="prIds.has(e.exerciseId)" :size="15" class="pr-mark" aria-label="Record" />
          </div>
          <div class="row wrap sets">
            <span v-for="(set, i) in e.sets" :key="i" class="set">{{ setLabel(set) }}</span>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="showFeedback && (log.rating || log.nextTime || log.comment)" class="card fb">
      <div class="card-title"><MessageSquareText :size="18" /><h2>Ton ressenti</h2></div>
      <p v-if="log.rating" class="row">
        <component :is="RATING_ICONS[log.rating].icon" :size="22" class="accent" /> {{ RATING_ICONS[log.rating].label }}
        <span class="muted small">({{ log.rating }}/5)</span>
      </p>
      <p v-if="log.nextTime" class="small">La prochaine fois : <strong>{{ log.nextTime }}</strong></p>
      <p v-if="log.comment" class="comment">{{ log.comment }}</p>
    </section>
  </div>
</template>

<style scoped>
.recap { display: grid; gap: 1rem; }
.hero { display: grid; justify-items: center; text-align: center; gap: 0.35rem; padding: 0.5rem 0 0; }
.hero .eyebrow { text-transform: none; letter-spacing: 0.02em; }
.trophy { display: grid; place-items: center; width: 80px; height: 80px; border-radius: 50%; background: var(--gradient); color: var(--on-accent); margin-bottom: 0.4rem;
  box-shadow: 0 0 0 10px color-mix(in srgb, var(--accent) 15%, transparent); }
@media (prefers-reduced-motion: no-preference) { .trophy.animate { animation: pop 0.6s cubic-bezier(0.2, 1.6, 0.4, 1); } }
@keyframes pop { from { transform: scale(0.3); } to { transform: scale(1); } }
.hero h1 { font-size: clamp(1.7rem, 6vw, 2.4rem); }
.cheer { margin: 0; display: flex; gap: 0.7rem; padding: 1rem 1.1rem; border-radius: var(--radius); border-left: 4px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--surface)); font-size: 1.05rem; font-weight: 600; line-height: 1.45; }
.cheer svg { color: var(--accent); flex: none; margin-top: 2px; }
.cheer p { margin: 0; }
.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; }
@media (min-width: 720px) { .stats { grid-template-columns: repeat(4, 1fr); } }
.stat { display: grid; justify-items: center; gap: 0.15rem; padding: 0.9rem 0.5rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); text-align: center; }
.stat svg { color: var(--accent); }
.stat strong { font-family: var(--font-display); font-size: 1.5rem; line-height: 1.1; }
.stat span { font-size: 0.75rem; color: var(--muted); }
.equiv { display: grid; gap: 0.8rem; text-align: center; justify-items: center; border-color: color-mix(in srgb, var(--accent) 45%, var(--border)); }
.big-equiv { display: flex; align-items: center; gap: 0.8rem; font-size: 1.3rem; }
.big-equiv svg { color: var(--accent); }
.big-equiv strong { font-family: var(--font-display); font-size: 2.6rem; color: var(--accent); }
.others { gap: 0.35rem; justify-content: center; }
.prs { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.prs li { display: grid; grid-template-columns: 1fr auto; column-gap: 0.75rem; padding: 0.6rem 0.8rem; border-radius: 12px; background: var(--bg); }
.prs strong { color: var(--accent); font-family: var(--font-display); font-size: 1.2rem; grid-row: span 2; align-self: center; }
.exos { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.exos li { display: grid; gap: 0.35rem; padding: 0.65rem 0.8rem; border-radius: 12px; background: var(--bg); }
.exo-head { display: flex; align-items: center; gap: 0.4rem; font-weight: 600; }
.exo-head a { color: var(--text); }
.pr-mark { color: var(--accent); flex: none; }
.sets { gap: 0.3rem; }
.set { font-size: 0.8rem; padding: 0.2rem 0.55rem; border-radius: 999px; background: var(--surface-2); font-variant-numeric: tabular-nums; }
.fb { display: grid; gap: 0.45rem; }
.fb p { margin: 0; }
.accent { color: var(--accent); }
.comment { padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--bg); font-size: 0.92rem; }
</style>
