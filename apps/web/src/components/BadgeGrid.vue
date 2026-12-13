<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../i18n';
import { BADGE_ICONS, percent } from '../services/gamification';
import type { Badge } from '../services/types';

/** Tous les badges : débloqués en couleur (avec la date), les autres atténués avec leur progression. */
defineProps<{ badges: Badge[] }>();
const { t } = useI18n();
</script>

<template>
  <ul class="badges">
    <li v-for="b in badges" :key="b.id" class="badge" :class="{ earned: b.earnedOn }">
      <span class="icon"><component :is="BADGE_ICONS[b.id]" :size="22" /></span>
      <strong>{{ t(`badge.${b.id}.title`) }}</strong>
      <span class="small muted">{{ t(`badge.${b.id}.desc`) }}</span>
      <span v-if="b.earnedOn" class="small when">{{ t('game.earnedOn', { date: formatDate(b.earnedOn, { day: 'numeric', month: 'short', year: 'numeric' }) }) }}</span>
      <template v-else>
        <div class="progress"><span :style="{ width: `${percent(b.progress, b.target)}%` }" /></div>
        <span class="small muted">{{ formatNumber(b.progress) }} / {{ formatNumber(b.target) }}</span>
      </template>
    </li>
  </ul>
</template>

<style scoped>
.badges { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(8.25rem, 1fr)); gap: 0.6rem; }
.badge { display: grid; gap: 0.3rem; align-content: start; padding: 0.7rem; min-width: 0; border-radius: 14px; background: var(--bg); border: 1px solid var(--border); }
.badge:not(.earned) { opacity: 0.6; }
.badge:not(.earned) .icon { background: var(--surface-2); color: var(--muted); }
.icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--gradient); color: var(--on-accent); }
.badge strong { font-size: 0.9rem; line-height: 1.2; }
.when { color: var(--accent-text); }
.progress { height: 6px; }
</style>
