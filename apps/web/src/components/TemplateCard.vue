<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CalendarDays, ChevronDown, Clock, MapPin, Signal } from '@lucide/vue';
import { ref } from 'vue';
import { estimateMinutes } from '../composables/useFollowedPrograms';
import { supersetSlots } from '../services/superset';
import { enumLabel } from '../services/labels';
import type { ProgramTemplate, Workout } from '../services/types';
import { useTrainingStore } from '../stores/training';
import GoalIcon from './GoalIcon.vue';

defineProps<{ template: ProgramTemplate; busy?: boolean }>();
const emit = defineEmits<{ choose: []; customize: [] }>();
const training = useTrainingStore();
const { t } = useI18n();
const open = ref(false);
const slotsOf = (w: Workout) => supersetSlots(w.exercises);
</script>

<template>
  <article class="card tpl">
    <div class="top">
      <span class="goal"><GoalIcon :goal="template.goal" :size="22" /></span>
      <div>
        <p class="eyebrow">{{ enumLabel('goal', template.goal) }}</p>
        <h2>{{ template.name }}</h2>
      </div>
    </div>
    <p class="muted">{{ template.summary }}</p>
    <div class="row wrap facts">
      <span class="chip"><CalendarDays :size="14" /> {{ t('template.perWeek', { n: template.sessionsPerWeek }) }}</span>
      <span class="chip"><Clock :size="14" /> {{ t('common.weeksCount', template.durationWeeks) }}</span>
      <span class="chip"><Signal :size="14" /> {{ enumLabel('level', template.level) }}</span>
      <span class="chip"><MapPin :size="14" /> {{ enumLabel('location', template.location) }}</span>
    </div>

    <button class="details-toggle" :aria-expanded="open" @click="open = !open">
      <ChevronDown :size="16" :class="{ rot: open }" /> {{ t(open ? 'template.hideSessions' : 'template.showSessions') }}
    </button>
    <div v-if="open" class="details">
      <div v-for="w in template.workouts" :key="w.id" class="w">
        <strong>{{ w.name }}</strong> <span class="muted small">· {{ t('common.approxMin', { n: estimateMinutes(w) }) }}</span>
        <ul>
          <li v-for="(pe, i) in w.exercises" :key="i">
            <span v-if="slotsOf(w)[i]" class="ss-tag">{{ slotsOf(w)[i]!.label }}</span>
            {{ training.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId }}
            <span class="muted">— {{ pe.sets > 1 ? `${pe.sets} × ` : '' }}{{ pe.reps }}</span>
          </li>
        </ul>
      </div>
      <ul class="tips"><li v-for="tip in template.tips" :key="tip">{{ tip }}</li></ul>
    </div>

    <div class="actions">
      <button class="btn" :disabled="busy" @click="emit('choose')">{{ t('template.choose') }}</button>
      <button class="btn btn-ghost" :disabled="busy" @click="emit('customize')">{{ t('template.adapt') }}</button>
    </div>
  </article>
</template>

<style scoped>
.tpl { display: grid; gap: 0.75rem; align-content: start; }
.top { display: flex; gap: 0.8rem; align-items: center; }
.goal { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: var(--gradient); color: var(--on-accent); flex: none; }
.facts { gap: 0.35rem; }
.details-toggle { display: inline-flex; align-items: center; gap: 0.3rem; background: none; border: 0; padding: 0; color: var(--accent-text); font: inherit; font-weight: 600; cursor: pointer; justify-self: start; }
.rot { transform: rotate(180deg); }
.details { display: grid; gap: 0.75rem; padding: 0.75rem; background: var(--bg); border-radius: 12px; border: 1px solid var(--border); font-size: 0.9rem; }
.details ul { margin: 0.3rem 0 0; padding-left: 1.1rem; }
.tips { color: var(--muted); }
.actions { display: grid; grid-template-columns: 1.6fr 1fr; gap: 0.5rem; margin-top: auto; }
</style>
