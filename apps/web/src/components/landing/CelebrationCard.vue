<script setup lang="ts">
import { Car, Trophy } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { formatNumber } from '../../i18n';

/** Aperçu de l'écran de fin de séance (valeurs d'exemple). */
const { t } = useI18n();
const VOLUME_T = 4.9;
const CARS = 4;
</script>

<template>
  <div class="celebration" aria-hidden="true">
    <span class="eyebrow">{{ t('login.preview.done') }}</span>
    <strong class="big">{{ t('progress.tons', { n: formatNumber(VOLUME_T) }) }}</strong>
    <span class="equiv"><Car :size="16" /> ≈ {{ CARS }} {{ t('enum.equiv.car', CARS) }}</span>
    <span class="chip chip-accent"><Trophy :size="14" /> {{ t('login.preview.record') }}</span>
  </div>
</template>

<style scoped>
.celebration { display: grid; gap: 0.35rem; justify-items: start; }
.big { font-family: var(--font-display); font-size: 2.4rem; line-height: 1; background: var(--gradient); -webkit-background-clip: text; background-clip: text; color: transparent; }
.equiv { display: inline-flex; align-items: center; gap: 0.35rem; color: var(--muted); font-size: 0.9rem; }
.chip { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.75rem; }
</style>
