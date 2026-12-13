<script setup lang="ts">
import type { Component } from 'vue';
defineProps<{ icon: Component; label: string; value: string | number; unit?: string; hint?: string }>();
</script>

<template>
  <div class="tile">
    <span class="ico"><component :is="icon" :size="18" /></span>
    <span class="label">{{ label }}</span>
    <span class="value">{{ value }}<small v-if="unit"> {{ unit }}</small></span>
    <span v-if="hint" class="hint">{{ hint }}</span>
  </div>
</template>

<style scoped>
.tile { display: grid; gap: 0.2rem; padding: 1rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); }
.ico { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; margin-bottom: 0.4rem;
  background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent-text); }
.label { font-size: 0.75rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; }
.value { font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; line-height: 1.1; }
.value small { font-size: 0.95rem; color: var(--muted); font-weight: 500; }
.hint { font-size: 0.8rem; color: var(--muted); }
</style>
