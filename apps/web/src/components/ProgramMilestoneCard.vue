<script setup lang="ts">
import { Flag, LayoutGrid, RotateCcw, Target, TimerReset, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '../i18n';
import type { FollowedProgram } from '../composables/useFollowedPrograms';
import { shouldRemind } from '../services/milestone';
import { useProgramsStore } from '../stores/programs';

/** Rappel de fin de programme / de phase : prévient 10 jours avant, propose la suite, ne touche jamais à l'historique. */
const props = defineProps<{ program: FollowedProgram; always?: boolean }>();
const programs = useProgramsStore();
const { t } = useI18n();
const active = computed(() => props.program);
const milestone = computed(() => props.program.milestone);
const busy = ref(false);

const storageKey = computed(() => (milestone.value ? `reprise.milestone.${active.value.programId}.${milestone.value.endDate}` : ''));
const snoozedUntil = ref(0);
const snoozed = computed(() => {
  if (!storageKey.value) return false;
  return Math.max(snoozedUntil.value, Number(localStorage.getItem(storageKey.value) ?? 0)) > Date.now();
});
const visible = computed(() => shouldRemind(milestone.value) && (props.always || !snoozed.value));
const ended = computed(() => (milestone.value?.daysLeft ?? 1) < 0);
const endLabel = computed(() =>
  milestone.value ? formatDate(milestone.value.endDate, { weekday: 'long', day: 'numeric', month: 'long' }) : '',
);
const title = computed(() => {
  const m = milestone.value;
  if (!m) return '';
  const what = t(`milestone.kind.${m.kind}`);
  if (ended.value) return t('milestone.ended', { what });
  if (m.daysLeft === 0) return t('milestone.today', { what });
  return t('milestone.inDays', { what, n: m.daysLeft }, m.daysLeft);
});

function snooze() {
  const until = Date.now() + 3 * 86400000;
  localStorage.setItem(storageKey.value, String(until));
  snoozedUntil.value = until;
}
async function extend(weeks: number) {
  const p = active.value.program;
  if (!p) return;
  busy.value = true;
  try {
    await programs.save({ ...p, durationWeeks: (p.durationWeeks ?? 0) + weeks });
  } finally {
    busy.value = false;
  }
}
async function restart() {
  const p = active.value.program;
  if (!p) return;
  busy.value = true;
  try {
    await programs.save({ ...p, startedOn: new Date().toLocaleDateString('sv-SE') });
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section v-if="visible && milestone" class="card milestone" :class="{ ended }" aria-live="polite">
    <header class="row between">
      <div class="row head"><Flag :size="20" /><h2>{{ title }}</h2></div>
      <button v-if="!always" class="icon-btn" :aria-label="t('milestone.snooze')" :title="t('milestone.snooze')" @click="snooze"><X :size="16" /></button>
    </header>
    <p class="muted">
      <template v-if="milestone.kind === 'phase'">
        {{ t('milestone.phaseText', { name: active.name, date: endLabel, next: milestone.nextName }) }}
      </template>
      <template v-else>
        {{ t(ended ? 'milestone.programEndedText' : 'milestone.programText', { name: active.name, date: endLabel, week: milestone.week, total: milestone.totalWeeks }) }}
      </template>
    </p>
    <div class="row wrap actions">
      <template v-if="active.custom">
        <button class="btn btn-sm" :disabled="busy" @click="extend(4)"><TimerReset :size="16" /> {{ t('milestone.extend') }}</button>
        <button class="btn btn-ghost btn-sm" :disabled="busy" @click="restart"><RotateCcw :size="16" /> {{ t('milestone.restart') }}</button>
      </template>
      <RouterLink v-else :to="`/programme?onglet=base&plan=${active.programId}`" class="btn btn-sm">{{ t('milestone.nextPhase') }}</RouterLink>
      <RouterLink to="/programme?onglet=catalog" class="btn btn-ghost btn-sm"><LayoutGrid :size="16" /> {{ t('milestone.change') }}</RouterLink>
      <RouterLink to="/reglages" class="btn btn-ghost btn-sm"><Target :size="16" /> {{ t('milestone.goals') }}</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.milestone { display: grid; gap: 0.6rem; border-color: color-mix(in srgb, var(--accent) 60%, var(--border)); background: color-mix(in srgb, var(--accent) 8%, var(--surface)); margin-bottom: 1rem; }
.milestone.ended { border-color: var(--accent); }
.head { gap: 0.5rem; }
.head svg { color: var(--accent-text); }
.actions { gap: 0.45rem; }
</style>
