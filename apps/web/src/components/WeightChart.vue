<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { computed } from 'vue';

const { t } = useI18n();
const props = defineProps<{ points: { weekStart: string; avgKg: number }[]; target: number }>();
const W = 320;
const H = 140;
const P = 24;

const chart = computed(() => {
  const values = [...props.points.map((p) => p.avgKg), props.target];
  const min = Math.floor(Math.min(...values) - 1);
  const max = Math.ceil(Math.max(...values) + 1);
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(props.points.length - 1, 1);
  const y = (v: number) => H - P - ((v - min) * (H - 2 * P)) / (max - min);
  return {
    min, max,
    path: props.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.avgKg).toFixed(1)}`).join(' '),
    dots: props.points.map((p, i) => ({ cx: x(i), cy: y(p.avgKg), label: `${p.weekStart} : ${p.avgKg} kg` })),
    targetY: y(props.target),
  };
});
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="t('charts.weightLabel')" class="chart">
    <line :x1="P" :x2="W - P" :y1="chart.targetY" :y2="chart.targetY" class="target" />
    <text :x="W - P" :y="chart.targetY - 4" text-anchor="end" class="lbl">{{ t('charts.target', { n: target }) }}</text>
    <text :x="2" :y="P" class="lbl">{{ chart.max }}</text>
    <text :x="2" :y="H - P" class="lbl">{{ chart.min }}</text>
    <path :d="chart.path" class="line" />
    <circle v-for="d in chart.dots" :key="d.label" :cx="d.cx" :cy="d.cy" r="3.5" class="dot"><title>{{ d.label }}</title></circle>
  </svg>
</template>

<style scoped>
.chart { width: 100%; height: auto; }
.line { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round; }
.dot { fill: var(--accent); }
.target { stroke: var(--muted); stroke-dasharray: 4 4; }
.lbl { fill: var(--muted); font-size: 10px; }
</style>
