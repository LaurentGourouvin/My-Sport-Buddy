<script setup lang="ts">
import { Clock, Dumbbell, ListChecks, Medal, MessageSquareText, Quote, Repeat, Trophy, Weight } from '@lucide/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../i18n';
import { EQUIVALENCE_ICONS, RATING_ICONS } from '../services/feedback';
import { durationHeadline, formatDuration } from '../services/format';
import { enumLabel } from '../services/labels';
import type { SetLog, WorkoutRecap } from '../services/types';
import { useTrainingStore } from '../stores/training';

/** Récap complet d'une séance : utilisé en fin de séance et depuis le calendrier ou l'historique. */
const props = defineProps<{ recap: WorkoutRecap; programName?: string; showFeedback?: boolean; animate?: boolean }>();
const { t } = useI18n();
const training = useTrainingStore();

const summary = computed(() => props.recap.summary);
const log = computed(() => props.recap.log);
const exerciseName = (id: string) => training.exerciseById(id)?.name ?? id;

/** Une seule équivalence : la plus grosse qui fait au moins 1 objet (sinon la plus petite disponible). */
const equivalence = computed(() => summary.value.comparisons.find((c) => c.count >= 1) ?? summary.value.comparisons.at(-1));
const title = computed(() => durationHeadline(log.value.durationSeconds, log.value.id ?? log.value.date) ?? t('recap.finished'));
const dateLabel = computed(() => formatDate(log.value.date, { weekday: 'long', day: 'numeric', month: 'long' }));
const prIds = computed(() => new Set(summary.value.personalRecords.map((p) => p.exerciseId)));

/** Exercices dans l'ordre de la séance, avec leurs séries triées. */
const exercises = computed(() => {
  const groups = new Map<string, SetLog[]>();
  for (const set of log.value.sets) groups.set(set.exerciseId, [...(groups.get(set.exerciseId) ?? []), set]);
  return [...groups].map(([exerciseId, sets]) => ({ exerciseId, sets: sets.toSorted((a, b) => a.setIndex - b.setIndex) }));
});
const setLabel = (set: SetLog) => (set.weightKg ? `${formatNumber(set.weightKg)} kg × ${set.reps}` : `${set.reps}`);
</script>

<template>
  <div class="recap">
    <header class="hero">
      <span class="trophy" :class="{ animate }"><Trophy :size="38" /></span>
      <p class="eyebrow">{{ programName ? `${programName} · ` : '' }}{{ dateLabel }}</p>
      <h1>{{ title }}</h1>
      <p class="muted">{{ log.workoutName ?? t('recap.session') }}</p>
    </header>

    <blockquote v-if="recap.encouragement" class="cheer">
      <Quote :size="22" aria-hidden="true" />
      <p>{{ recap.encouragement }}</p>
    </blockquote>

    <section class="stats">
      <div class="stat"><Clock :size="18" /><strong>{{ log.durationSeconds ? formatDuration(log.durationSeconds) : '—' }}</strong><span>{{ t('recap.duration') }}</span></div>
      <div class="stat"><Weight :size="18" /><strong>{{ formatNumber(summary.volumeKg) }} kg</strong><span>{{ t('recap.lifted') }}</span></div>
      <div class="stat"><Dumbbell :size="18" /><strong>{{ summary.sets }}</strong><span>{{ t('recap.sets') }}</span></div>
      <div class="stat"><Repeat :size="18" /><strong>{{ summary.reps }}</strong><span>{{ t('recap.reps') }}</span></div>
    </section>

    <section v-if="equivalence" class="card equiv">
      <p class="eyebrow">{{ t('recap.equivalent') }}</p>
      <div class="big-equiv">
        <component :is="EQUIVALENCE_ICONS[equivalence.id]" :size="48" />
        <span><strong>{{ formatNumber(equivalence.count) }}</strong> {{ t(`enum.equiv.${equivalence.id}`, equivalence.count) }}</span>
      </div>
    </section>

    <section v-if="summary.personalRecords.length" class="card">
      <div class="card-title"><Medal :size="18" /><h2>{{ t('recap.records') }}</h2></div>
      <ul class="prs">
        <li v-for="pr in summary.personalRecords" :key="pr.exerciseId">
          <span>{{ exerciseName(pr.exerciseId) }}</span>
          <strong>{{ formatNumber(pr.weightKg) }} kg</strong>
          <span class="muted small">{{ pr.previousKg ? t('recap.before', { kg: formatNumber(pr.previousKg) }) : t('recap.firstTime') }}</span>
        </li>
      </ul>
    </section>

    <section v-if="exercises.length" class="card">
      <div class="card-title"><ListChecks :size="18" /><h2>{{ t('recap.exercises') }}</h2></div>
      <ul class="exos">
        <li v-for="e in exercises" :key="e.exerciseId">
          <div class="exo-head">
            <RouterLink :to="`/exercices/${e.exerciseId}`">{{ exerciseName(e.exerciseId) }}</RouterLink>
            <Medal v-if="prIds.has(e.exerciseId)" :size="15" class="pr-mark" :aria-label="t('recap.record')" />
          </div>
          <div class="row wrap sets">
            <span v-for="set in e.sets" :key="set.setIndex" class="set">{{ setLabel(set) }}</span>
          </div>
        </li>
      </ul>
    </section>
    <p v-else class="notice">{{ t('recap.empty') }}</p>

    <section v-if="showFeedback && (log.rating || log.nextTime || log.comment)" class="card fb">
      <div class="card-title"><MessageSquareText :size="18" /><h2>{{ t('recap.feeling') }}</h2></div>
      <p v-if="log.rating" class="row">
        <component :is="RATING_ICONS[log.rating]" :size="22" class="accent" /> {{ t(`rating.${log.rating}`) }}
        <span class="muted small">({{ log.rating }}/5)</span>
      </p>
      <p v-if="log.nextTime" class="small">{{ t('recap.nextTime', { v: enumLabel('nextTime', log.nextTime) }) }}</p>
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
/* Citation : serif italique pour trancher avec les titres sportifs (Oswald) et le texte (Inter). */
.cheer {
  margin: 0; display: flex; gap: 0.8rem; padding: 1.1rem 1.2rem; border-radius: var(--radius); border-left: 4px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--surface));
  font-family: var(--font-quote); font-style: italic; font-size: clamp(1.15rem, 3.6vw, 1.4rem); font-weight: 500; line-height: 1.4; letter-spacing: -0.005em;
}
.cheer svg { color: var(--accent); flex: none; margin-top: 4px; }
.cheer p { margin: 0; }
.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; }
@media (min-width: 720px) { .stats { grid-template-columns: repeat(4, 1fr); } }
.stat { display: grid; justify-items: center; gap: 0.15rem; padding: 0.9rem 0.5rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); text-align: center; }
.stat svg { color: var(--accent); }
.stat strong { font-family: var(--font-display); font-size: 1.5rem; line-height: 1.1; }
.stat span { font-size: 0.75rem; color: var(--muted); }
.equiv { display: grid; gap: 0.6rem; text-align: center; justify-items: center; border-color: color-mix(in srgb, var(--accent) 45%, var(--border)); }
.big-equiv { display: flex; align-items: center; gap: 0.8rem; font-size: 1.35rem; }
.big-equiv svg { color: var(--accent); }
.big-equiv strong { font-family: var(--font-display); font-size: 2.8rem; color: var(--accent); }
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
