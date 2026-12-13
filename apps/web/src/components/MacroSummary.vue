<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { computed } from 'vue';
import { energySplit, fmt, type Macros } from '../services/recipes';

const { t } = useI18n();
const props = defineProps<{ macros: Macros; label?: string; compact?: boolean }>();
const split = computed(() => energySplit(props.macros));
</script>

<template>
  <div class="ms" :class="{ compact }">
    <div class="kcal">
      <strong>{{ fmt(macros.kcal) }}</strong><span>{{ label ? t('macros.kcalLabel', { label }) : t('macros.kcal') }}</span>
    </div>
    <div class="macros">
      <span class="m p"><i />{{ fmt(macros.protein) }} g <small>{{ t('macros.protein') }}</small></span>
      <span class="m c"><i />{{ fmt(macros.carbs) }} g <small>{{ t('macros.carbs') }}</small></span>
      <span class="m f"><i />{{ fmt(macros.fat) }} g <small>{{ t('macros.fat') }}</small></span>
    </div>
    <!-- Répartition des calories : décoratif, les valeurs sont lisibles juste au-dessus. -->
    <div class="bar" aria-hidden="true">
      <span class="p" :style="{ width: `${split.protein}%` }" />
      <span class="c" :style="{ width: `${split.carbs}%` }" />
      <span class="f" :style="{ width: `${split.fat}%` }" />
    </div>
  </div>
</template>

<style scoped>
/* Protéines = accent du thème ; glucides et lipides en nuances neutres pour rester lisibles sur les 4 thèmes. */
.ms { display: grid; grid-template-columns: auto 1fr; gap: 0.35rem 1rem; align-items: center; }
.kcal { display: grid; line-height: 1; }
.kcal strong { font-family: var(--font-display); font-size: 2.1rem; font-weight: 700; }
.kcal span { font-size: 0.75rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; margin-top: 0.2rem; }
.macros { display: flex; flex-wrap: wrap; gap: 0.25rem 0.8rem; justify-content: flex-end; font-weight: 700; font-size: 0.95rem; }
.m { display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap; }
.m small { color: var(--muted); font-weight: 500; }
.m i { width: 8px; height: 8px; border-radius: 50%; }
.bar { grid-column: 1 / -1; display: flex; height: 6px; border-radius: 999px; overflow: hidden; background: var(--surface-2); gap: 2px; }
.p i, .bar .p { background: var(--accent); }
.c i, .bar .c { background: color-mix(in srgb, var(--text) 55%, transparent); }
.f i, .bar .f { background: color-mix(in srgb, var(--text) 25%, transparent); }
.compact .kcal strong { font-size: 1.5rem; }
.compact .macros { font-size: 0.85rem; }
</style>
