<script setup lang="ts">
import { Award, CalendarRange, Flame, Sparkles } from '@lucide/vue';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../i18n';
import { fetchGamification, fetchWrapped, percent } from '../services/gamification';
import type { Gamification, MonthlyWrapped } from '../services/types';
import BadgeGrid from './BadgeGrid.vue';
import MonthWrapped from './MonthWrapped.vue';

/** Onglet Trophées de Progrès : niveau, série, badges et bilan du mois. */
const props = defineProps<{ months: string[] }>();
const { t } = useI18n();
const game = ref<Gamification | null>(null);
const wrapped = ref<MonthlyWrapped | null>(null);
const month = ref<string | undefined>(undefined);
const earned = computed(() => game.value?.badges.filter((b) => b.earnedOn).length ?? 0);
const monthLabel = (m: string) => formatDate(`${m}-01`, { month: 'long', year: 'numeric' });
/** Mois proposés : ceux qui ont des séances, plus le mois en cours. */
const options = computed(() => [...new Set([game.value?.challenge.month, ...props.months].filter((m): m is string => !!m))].sort((a, b) => b.localeCompare(a)));

async function loadWrapped(m?: string) {
  wrapped.value = await fetchWrapped(m);
  month.value = wrapped.value.month;
}
onMounted(async () => {
  game.value = await fetchGamification();
  await loadWrapped();
});
watch(() => props.months.length, () => loadWrapped(month.value));
</script>

<template>
  <section v-if="game" class="card summary">
    <div class="sum"><Sparkles :size="20" /><strong>{{ t('game.level', { n: game.level }) }}</strong><span class="small muted">{{ formatNumber(game.xp) }} XP</span></div>
    <div class="sum"><Flame :size="20" /><strong>{{ game.streakWeeks }}</strong><span class="small muted">{{ t('game.bestStreak', { n: game.bestStreak }) }}</span></div>
    <div class="sum"><Award :size="20" /><strong>{{ earned }} / {{ game.badges.length }}</strong><span class="small muted">{{ t('game.badges') }}</span></div>
    <div class="progress full" :aria-label="t('game.levelProgress')"><span :style="{ width: `${percent(game.levelXp, game.levelSpan)}%` }" /></div>
    <p class="small muted full how">{{ t('game.how') }}</p>
  </section>

  <section class="card">
    <div class="card-title wrapped-title">
      <CalendarRange :size="18" /><h2>{{ t('wrapped.title') }}</h2>
      <select v-if="options.length" :value="month" class="month" :aria-label="t('progress.month')" @change="loadWrapped(($event.target as HTMLSelectElement).value)">
        <option v-for="m in options" :key="m" :value="m">{{ monthLabel(m) }}</option>
      </select>
    </div>
    <MonthWrapped v-if="wrapped" :data="wrapped" />
  </section>

  <section v-if="game" class="card">
    <div class="card-title"><Award :size="18" /><h2>{{ t('game.badges') }}</h2></div>
    <BadgeGrid :badges="game.badges" />
  </section>
</template>

<style scoped>
.card { margin-bottom: 1rem; }
.summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }
.sum { display: grid; justify-items: center; text-align: center; gap: 0.15rem; color: var(--accent-text); }
.sum strong { font-family: var(--font-display); font-size: 1.15rem; color: var(--text); text-transform: uppercase; }
.full { grid-column: 1 / -1; }
.how { margin: 0; }
.wrapped-title { flex-wrap: wrap; }
.month { margin-left: auto; width: auto; max-width: 100%; text-transform: capitalize; }
</style>
