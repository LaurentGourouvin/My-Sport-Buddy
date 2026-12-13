<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Flame, Pause, Play, Timer, X } from '@lucide/vue';
import { computed } from 'vue';
import { formatClock } from '../services/format';
import { useTimerStore } from '../stores/timer';

defineProps<{ raised?: boolean }>();
const timer = useTimerStore();
const { t } = useI18n();
const R = 26;
const C = 2 * Math.PI * R;
const dash = computed(() => `${C * timer.ratio} ${C}`);
</script>

<template>
  <Transition name="slide">
    <aside v-if="timer.active || timer.finished" class="timer" :class="{ raised, done: timer.finished, work: timer.mode === 'work' }" role="timer" aria-live="polite">
      <svg viewBox="0 0 64 64" class="ring" aria-hidden="true">
        <circle cx="32" cy="32" :r="R" class="track" />
        <circle cx="32" cy="32" :r="R" class="value" :stroke-dasharray="dash" />
      </svg>
      <div class="info">
        <span class="label">
          <Flame v-if="timer.mode === 'work'" :size="14" /><Timer v-else :size="14" />
          {{ timer.finished ? t(timer.mode === 'work' ? 'timer.workDone' : 'timer.restDone') : timer.label }}
        </span>
        <span class="clock">{{ timer.finished ? t(timer.mode === 'work' ? 'timer.ok' : 'timer.go') : formatClock(timer.remaining) }}</span>
      </div>
      <div class="controls">
        <template v-if="!timer.finished">
          <button class="icon-btn" :aria-label="t('timer.minus15')" @click="timer.add(-15)">−15</button>
          <button class="icon-btn" :aria-label="t('timer.plus15')" @click="timer.add(15)">+15</button>
          <button class="icon-btn" :aria-label="t(timer.paused ? 'timer.resume' : 'timer.pause')" @click="timer.togglePause()">
            <Play v-if="timer.paused" :size="18" /><Pause v-else :size="18" />
          </button>
        </template>
        <button class="icon-btn" :aria-label="t('timer.close')" @click="timer.stop()"><X :size="18" /></button>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.timer {
  position: fixed; z-index: 30; left: 0.5rem; right: 0.5rem;
  bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 0.6rem);
  display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.6rem;
  background: var(--surface); border: 1px solid var(--accent); border-radius: var(--radius);
  box-shadow: 0 12px 40px rgb(0 0 0 / 0.5);
}
.raised { bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 5.2rem); }
.done { background: var(--gradient); color: var(--on-accent); }
.work:not(.done) { border-color: var(--work); }
.work .value { stroke: var(--work); }
.done .icon-btn { background: rgb(0 0 0 / 0.15); color: inherit; border-color: transparent; }
.ring { width: 52px; height: 52px; transform: rotate(-90deg); flex: none; }
.track { fill: none; stroke: var(--surface-2); stroke-width: 6; }
.value { fill: none; stroke: var(--accent); stroke-width: 6; stroke-linecap: round; transition: stroke-dasharray 0.25s linear; }
.done .value, .done .track { stroke: rgb(0 0 0 / 0.2); }
.info { display: grid; flex: 1; min-width: 0; }
.label { display: flex; align-items: center; gap: 0.3rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.clock { font-family: var(--font-display); font-size: 1.9rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.controls { display: flex; gap: 0.35rem; }
.controls .icon-btn { font-size: 0.75rem; font-weight: 700; width: 36px; height: 36px; }
@media (max-width: 380px) { .ring { display: none; } }
@media (min-width: 1024px) {
  .timer { left: auto; right: 2rem; bottom: 2rem; width: 400px; }
  .timer.raised { bottom: 6.5rem; }
}
.slide-enter-active, .slide-leave-active { transition: transform 0.25s, opacity 0.25s; }
.slide-enter-from, .slide-leave-to { transform: translateY(20px); opacity: 0; }
</style>
