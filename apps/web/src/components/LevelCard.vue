<script setup lang="ts">
import { ChevronRight, Flame, Sparkles, Target } from '@lucide/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../i18n';
import { percent } from '../services/gamification';
import type { Gamification } from '../services/types';

/** Accueil : niveau et XP, série de semaines, défi du mois. */
const props = defineProps<{ data: Gamification }>();
const { t } = useI18n();
const monthName = computed(() => formatDate(`${props.data.challenge.month}-01`, { month: 'long' }));
const tonnes = (kg: number) => formatNumber(Math.round(kg / 100) / 10);
const earned = computed(() => props.data.badges.filter((b) => b.earnedOn).length);
</script>

<template>
  <section class="card level-card">
    <div class="top">
      <div class="lvl">
        <span class="lvl-badge"><Sparkles :size="16" /> {{ t('game.level', { n: data.level }) }}</span>
        <div class="progress" role="progressbar" :aria-valuenow="data.levelXp" :aria-valuemax="data.levelSpan" :aria-label="t('game.levelProgress')">
          <span :style="{ width: `${percent(data.levelXp, data.levelSpan)}%` }" />
        </div>
        <span class="muted small">{{ t('game.xpToNext', { xp: formatNumber(data.levelXp), span: formatNumber(data.levelSpan), next: data.level + 1 }) }}</span>
      </div>
      <div class="streak" :class="{ on: data.streakWeeks > 0 }">
        <Flame :size="26" />
        <strong>{{ data.streakWeeks }}</strong>
        <span class="small">{{ t('game.weeksStreak', data.streakWeeks) }}</span>
      </div>
    </div>
    <p class="muted small week">
      {{ t(data.week.done >= data.week.target ? 'game.weekDone' : 'game.thisWeek', { done: data.week.done, target: data.week.target }) }}
    </p>

    <div class="challenge">
      <p class="eyebrow"><Target :size="14" /> {{ t('game.challenge', { month: monthName }) }}</p>
      <div class="gauge">
        <span class="small">{{ t('game.challengeSessions', { done: data.challenge.sessions.done, target: data.challenge.sessions.target }) }}</span>
        <div class="progress"><span :style="{ width: `${percent(data.challenge.sessions.done, data.challenge.sessions.target)}%` }" /></div>
      </div>
      <div class="gauge">
        <span class="small">{{ t('game.challengeTonnage', { done: tonnes(data.challenge.tonnage.done), target: tonnes(data.challenge.tonnage.target) }) }}</span>
        <div class="progress"><span :style="{ width: `${percent(data.challenge.tonnage.done, data.challenge.tonnage.target)}%` }" /></div>
      </div>
    </div>
    <RouterLink to="/progression?onglet=trophees" class="link">{{ t('game.seeBadges', { n: earned, total: data.badges.length }) }} <ChevronRight :size="16" /></RouterLink>
  </section>
</template>

<style scoped>
.level-card { display: grid; gap: 0.75rem; margin-bottom: 1rem; }
.top { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 1rem; align-items: center; }
.lvl { display: grid; gap: 0.4rem; }
.lvl-badge { display: inline-flex; align-items: center; gap: 0.35rem; font-family: var(--font-display); font-size: 1.25rem; text-transform: uppercase; color: var(--accent); }
.streak { display: grid; justify-items: center; min-width: 4.5rem; padding: 0.5rem; border-radius: 14px; background: var(--bg); color: var(--muted); text-align: center; }
.streak.on { color: var(--accent); }
.streak strong { font-family: var(--font-display); font-size: 1.6rem; line-height: 1; color: var(--text); }
.week { margin: -0.25rem 0 0; }
.challenge { display: grid; gap: 0.55rem; padding-top: 0.75rem; border-top: 1px solid var(--border); }
.challenge .eyebrow { display: inline-flex; align-items: center; gap: 0.35rem; margin: 0; }
.gauge { display: grid; gap: 0.3rem; }
</style>
