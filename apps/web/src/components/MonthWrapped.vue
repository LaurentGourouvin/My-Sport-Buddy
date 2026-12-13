<script setup lang="ts">
import { CalendarCheck, Clock, Crown, Heart, Medal, Sparkles, TrendingDown, TrendingUp, Weight } from '@lucide/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../i18n';
import { BADGE_ICONS } from '../services/gamification';
import { formatDuration } from '../services/format';
import type { MonthlyWrapped } from '../services/types';
import { useTrainingStore } from '../stores/training';

/** Bilan d'un mois façon « Wrapped » : totaux, exercice préféré, meilleure séance, records, XP et badges. */
const props = defineProps<{ data: MonthlyWrapped }>();
const { t } = useI18n();
const training = useTrainingStore();
const exerciseName = (id: string) => training.exerciseById(id)?.name ?? id;
const tonnes = (kg: number) => formatNumber(Math.round(kg / 100) / 10);
const delta = computed(() => props.data.sessions - props.data.previous.sessions);
</script>

<template>
  <div class="wrapped">
    <p v-if="!data.sessions" class="muted">{{ t('wrapped.empty') }}</p>
    <template v-else>
      <div class="big">
        <div><CalendarCheck :size="18" /><strong>{{ data.sessions }}</strong><span>{{ t('wrapped.sessions', data.sessions) }}</span></div>
        <div><Weight :size="18" /><strong>{{ tonnes(data.volumeKg) }} t</strong><span>{{ t('wrapped.lifted') }}</span></div>
        <div><Clock :size="18" /><strong>{{ data.durationSeconds ? formatDuration(data.durationSeconds) : '—' }}</strong><span>{{ t('wrapped.time') }}</span></div>
        <div><Sparkles :size="18" /><strong>+{{ formatNumber(data.xp) }}</strong><span>XP</span></div>
      </div>
      <p v-if="data.previous.sessions" class="small trend" :class="{ up: delta >= 0 }">
        <TrendingUp v-if="delta >= 0" :size="16" /><TrendingDown v-else :size="16" />
        {{ t('wrapped.vsPrevious', { prev: data.previous.sessions }, data.previous.sessions) }}
      </p>
      <ul class="facts">
        <li v-if="data.favoriteExercise">
          <Heart :size="18" />
          <span>{{ t('wrapped.favorite') }} <strong>{{ exerciseName(data.favoriteExercise.exerciseId) }}</strong>
            <span class="muted"> · {{ t('wrapped.setsCount', data.favoriteExercise.sets) }}</span></span>
        </li>
        <li v-if="data.bestSession">
          <Crown :size="18" />
          <span>{{ t('wrapped.best') }} <strong>{{ data.bestSession.name ?? t('recap.session') }}</strong>
            <span class="muted"> · {{ formatDate(data.bestSession.date, { day: 'numeric', month: 'short' }) }} · {{ formatNumber(data.bestSession.volumeKg) }} kg</span></span>
        </li>
        <li v-for="r in data.records.slice(0, 5)" :key="`${r.exerciseId}-${r.date}`">
          <Medal :size="18" />
          <span>{{ exerciseName(r.exerciseId) }} <strong>{{ formatNumber(r.weightKg) }} kg</strong>
            <span class="muted"> · {{ t('recap.before', { kg: formatNumber(r.previousKg) }) }}</span></span>
        </li>
      </ul>
      <div v-if="data.badges.length" class="won">
        <span class="small muted">{{ t('wrapped.badges', data.badges.length) }}</span>
        <span v-for="id in data.badges" :key="id" class="chip"><component :is="BADGE_ICONS[id]" :size="14" /> {{ t(`badge.${id}.title`) }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wrapped { display: grid; gap: 0.85rem; }
.big { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; }
@media (min-width: 720px) { .big { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.big > div { display: grid; gap: 0.15rem; padding: 0.75rem; border-radius: 14px; background: var(--bg); color: var(--accent-text); }
.big strong { font-family: var(--font-display); font-size: 1.5rem; color: var(--text); line-height: 1.1; }
.big span { font-size: 0.78rem; color: var(--muted); }
.trend { display: inline-flex; align-items: center; gap: 0.35rem; margin: 0; color: var(--muted); }
.trend.up { color: var(--accent-text); }
.facts { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.55rem; }
.facts li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.6rem; align-items: start; }
.facts li > svg { color: var(--accent-text); margin-top: 2px; }
.won { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
</style>
