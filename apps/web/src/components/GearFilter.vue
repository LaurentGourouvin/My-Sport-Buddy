<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { GEAR_ICONS, GEARS } from '../services/catalog';
import { enumLabel } from '../services/labels';
import type { Gear } from '../services/types';

/** Filtre par matériel (sans matériel, élastique, matériel) ; '' = tout. Sans bouton « Toutes », retoucher un filtre l'enlève. */
withDefaults(defineProps<{ gears?: readonly Gear[]; allLabel?: string }>(), { gears: () => GEARS, allLabel: '' });
const model = defineModel<Gear | ''>({ required: true });
const { t } = useI18n();
</script>

<template>
  <div class="row wrap gear-filter" role="group" :aria-label="t('alternatives.filter')">
    <button v-if="allLabel" type="button" class="chip" :class="{ on: !model }" :aria-pressed="!model" @click="model = ''">{{ allLabel }}</button>
    <button v-for="g in gears" :key="g" type="button" class="chip" :class="{ on: model === g }" :aria-pressed="model === g" @click="model = model === g && !allLabel ? '' : g">
      <component :is="GEAR_ICONS[g]" :size="14" /> {{ enumLabel('gear', g) }}
    </button>
  </div>
</template>

<style scoped>
.gear-filter { gap: 0.35rem; }
.gear-filter .chip { min-height: 36px; padding: 0 0.85rem; font-size: 0.85rem; }
</style>
