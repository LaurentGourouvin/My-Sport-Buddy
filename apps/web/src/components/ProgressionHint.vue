<script setup lang="ts">
import { ChevronsUp, Equal, Plus, Target, TrendingDown, TrendingUp } from '@lucide/vue';
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatNumber } from '../i18n';
import { type ExerciseTarget, INCREMENT_CHOICES, type ProgressionAction } from '../services/types';

/** Surcharge progressive : objectif du jour pour un exercice, et palier de charge réglable. */
/** `loadable` : faux pour un élastique (pas de lest à proposer). */
const props = withDefaults(defineProps<{ target: ExerciseTarget; loadable?: boolean }>(), { loadable: true });
const emit = defineEmits<{ increment: [kg: number] }>();
const { t, te } = useI18n();

const ICONS: Record<ProgressionAction, Component> = { start: Target, increase: TrendingUp, reps: ChevronsUp, hold: Equal, deload: TrendingDown };

/** Lest proposé quand on en ajoute à un exercice au poids du corps (gilet, ceinture, haltère). */
const WEIGHTED_STEP = 2.5;
const actionKey = computed(() => (props.target.bodyweight && props.target.action === 'start' ? 'startBodyweight' : props.target.action));
/** Au poids du corps, certaines explications ont leur propre texte (pas de « charge »). */
const reasonKey = computed(() => {
  const key = `progression.reason.${props.target.reason}`;
  return props.target.bodyweight && te(`${key}Bodyweight`) ? `${key}Bodyweight` : key;
});
const kg = (n: number) => formatNumber(n, 2);
const params = computed(() => ({ low: props.target.repRange[0], high: props.target.repRange[1], inc: kg(props.target.incrementKg) }));

/** « 3 × 8 · 42,5 kg » si tout est pareil, « 62,5 kg · 10 · 10 · 8 reps » à charge égale, sinon série par série. */
const summary = computed(() => {
  const sets = props.target.sets;
  const [first] = sets;
  const sameLoad = sets.every((s) => s.weightKg === first.weightKg);
  if (!sameLoad) return sets.map((s) => t('workout.setKg', { kg: kg(s.weightKg ?? 0), reps: s.reps })).join(' · ');
  const values = { n: sets.length, reps: first.reps, kg: kg(first.weightKg ?? 0) };
  if (sets.some((s) => s.reps !== first.reps)) {
    const reps = sets.map((s) => s.reps).join(' · ');
    return first.weightKg ? t('progression.sameLoad', { ...values, reps }) : t('progression.reps', { reps });
  }
  return first.weightKg ? t('progression.sameSets', values) : t('progression.sameSetsNoLoad', values);
});
</script>

<template>
  <div class="hint" :class="target.action">
    <p class="head">
      <component :is="ICONS[target.action]" :size="16" />
      <strong>{{ t(`progression.action.${actionKey}`, params) }}</strong>
      <span v-if="target.action !== 'start'" class="goal">{{ summary }}</span>
    </p>
    <p class="small muted">{{ t(reasonKey, params) }}</p>
    <button v-if="target.bodyweight && loadable" class="chip add-load" @click="emit('increment', WEIGHTED_STEP)">
      <Plus :size="13" /> {{ t('progression.addLoad') }}
    </button>
    <label v-else-if="!target.bodyweight" class="step small muted">
      {{ t('progression.increment') }}
      <select :value="target.incrementKg" :aria-label="t('progression.incrementHelp')" @change="emit('increment', Number(($event.target as HTMLSelectElement).value))">
        <option v-for="c in INCREMENT_CHOICES" :key="c" :value="c">{{ c ? t('progression.incrementKg', { n: kg(c) }) : t('progression.noIncrement') }}</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.hint { max-width: 560px; display: grid; gap: 0.3rem; padding: 0.65rem 0.75rem; border-radius: var(--radius-sm); background: var(--surface-2); border-left: 3px solid var(--border); }
.hint.increase, .hint.reps { border-left-color: var(--accent); }
.hint.deload { border-left-color: var(--work); }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
.increase .head svg, .reps .head svg { color: var(--accent-text); }
.goal { font-family: var(--font-display); font-weight: 700; margin-left: auto; font-variant-numeric: tabular-nums; }
.step { display: flex; align-items: center; gap: 0.5rem; }
.add-load { justify-self: start; }
.step select { width: auto; min-height: 34px; padding: 0 0.6rem; font-size: 0.85rem; }
</style>
