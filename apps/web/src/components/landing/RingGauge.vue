<script setup lang="ts">
import { computed } from 'vue';

/** Anneau SVG décoratif : une ou plusieurs parts (chrono, répartition des macros…). */
const props = withDefaults(defineProps<{ parts: { value: number; color: string }[]; size?: number; label?: string; caption?: string }>(), {
  size: 120,
});
const R = 42;
const C = 2 * Math.PI * R;
const arcs = computed(() => {
  const total = props.parts.reduce((s, p) => s + p.value, 0) || 1;
  let offset = 0;
  return props.parts.map((p) => {
    const length = (p.value / total) * C;
    const arc = { color: p.color, dash: `${Math.max(0, length - 3)} ${C}`, offset: -offset };
    offset += length;
    return arc;
  });
});
</script>

<template>
  <div class="ring" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" :r="R" class="track" />
      <circle
        v-for="(a, i) in arcs" :key="i" cx="50" cy="50" :r="R" class="arc"
        :stroke="a.color" :stroke-dasharray="a.dash" :stroke-dashoffset="a.offset"
      />
    </svg>
    <div v-if="label" class="center">
      <strong>{{ label }}</strong>
      <span v-if="caption">{{ caption }}</span>
    </div>
  </div>
</template>

<style scoped>
.ring { position: relative; flex: none; }
svg { width: 100%; height: 100%; transform: rotate(-90deg); }
circle { fill: none; stroke-width: 9; }
.track { stroke: var(--surface-2); }
.arc { stroke-linecap: round; }
.center { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; line-height: 1.1; }
.center strong { font-family: var(--font-display); font-size: 1.5rem; }
.center span { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
</style>
