<script setup lang="ts">
import { computed } from 'vue';
import { formatNumber } from '../i18n';

/** Petit histogramme accessible (barres CSS), sans librairie. */
const props = defineProps<{ bars: { label: string; value: number; title?: string; highlight?: boolean }[]; unit?: string }>();
const max = computed(() => Math.max(1, ...props.bars.map((b) => b.value)));
</script>

<template>
  <figure class="wrap">
  <figcaption class="sr-only">{{ bars.map((b) => `${b.label} : ${b.value}${unit ?? ''}`).join(', ') }}</figcaption>
  <div class="chart" aria-hidden="true">
    <div v-for="b in bars" :key="b.label" class="col" :title="b.title ?? `${b.value}${unit ?? ''}`">
      <span class="val">{{ b.value ? formatNumber(b.value) : '' }}</span>
      <span class="bar" :class="{ hl: b.highlight }" :style="{ height: `${(b.value / max) * 100}%` }" />
      <span class="lbl">{{ b.label }}</span>
    </div>
  </div>
  </figure>
</template>

<style scoped>
.wrap { margin: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.chart { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 0.35rem; height: 150px; align-items: end; }
.col { display: grid; grid-template-rows: auto 1fr auto; height: 100%; gap: 0.2rem; justify-items: center; min-width: 0; }
.val { font-size: 0.65rem; color: var(--muted); font-weight: 600; white-space: nowrap; }
.bar { align-self: end; width: 100%; max-width: 34px; min-height: 3px; border-radius: 6px 6px 2px 2px; background: color-mix(in srgb, var(--accent) 45%, var(--surface-2)); }
.bar.hl { background: var(--gradient); }
.lbl { font-size: 0.62rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
</style>
