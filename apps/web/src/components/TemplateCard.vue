<script setup lang="ts">
import { CalendarDays, ChevronDown, Clock, MapPin, Signal } from '@lucide/vue';
import { ref } from 'vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { LOCATIONS } from '../services/catalog';
import type { ProgramTemplate } from '../services/types';
import { useTrainingStore } from '../stores/training';
import GoalIcon from './GoalIcon.vue';

defineProps<{ template: ProgramTemplate; busy?: boolean }>();
const emit = defineEmits<{ choose: []; customize: [] }>();
const t = useTrainingStore();
const open = ref(false);
</script>

<template>
  <article class="card tpl">
    <div class="top">
      <span class="goal"><GoalIcon :goal="template.goal" :size="22" /></span>
      <div>
        <p class="eyebrow">{{ template.goal }}</p>
        <h2>{{ template.name }}</h2>
      </div>
    </div>
    <p class="muted">{{ template.summary }}</p>
    <div class="row wrap facts">
      <span class="chip"><CalendarDays :size="14" /> {{ template.sessionsPerWeek }} séances / sem.</span>
      <span class="chip"><Clock :size="14" /> {{ template.durationWeeks }} semaines</span>
      <span class="chip"><Signal :size="14" /> {{ template.level }}</span>
      <span class="chip"><MapPin :size="14" /> {{ LOCATIONS[template.location] }}</span>
    </div>

    <button class="details-toggle" :aria-expanded="open" @click="open = !open">
      <ChevronDown :size="16" :class="{ rot: open }" /> {{ open ? 'Masquer' : 'Voir' }} les séances
    </button>
    <div v-if="open" class="details">
      <div v-for="w in template.workouts" :key="w.id" class="w">
        <strong>{{ w.name }}</strong> <span class="muted small">· ~{{ estimateMinutes(w) }} min</span>
        <ul>
          <li v-for="(pe, i) in w.exercises" :key="i">
            {{ t.exerciseById(pe.exerciseId)?.name ?? pe.exerciseId }}
            <span class="muted">— {{ pe.sets > 1 ? `${pe.sets} × ` : '' }}{{ pe.reps }}</span>
          </li>
        </ul>
      </div>
      <ul class="tips"><li v-for="tip in template.tips" :key="tip">{{ tip }}</li></ul>
    </div>

    <div class="actions">
      <button class="btn" :disabled="busy" @click="emit('choose')">Choisir ce programme</button>
      <button class="btn btn-ghost" :disabled="busy" @click="emit('customize')">L'adapter</button>
    </div>
  </article>
</template>

<style scoped>
.tpl { display: grid; gap: 0.75rem; align-content: start; }
.top { display: flex; gap: 0.8rem; align-items: center; }
.goal { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: var(--gradient); color: var(--on-accent); flex: none; }
.facts { gap: 0.35rem; }
.details-toggle { display: inline-flex; align-items: center; gap: 0.3rem; background: none; border: 0; padding: 0; color: var(--accent); font: inherit; font-weight: 600; cursor: pointer; justify-self: start; }
.rot { transform: rotate(180deg); }
.details { display: grid; gap: 0.75rem; padding: 0.75rem; background: var(--bg); border-radius: 12px; border: 1px solid var(--border); font-size: 0.9rem; }
.details ul { margin: 0.3rem 0 0; padding-left: 1.1rem; }
.tips { color: var(--muted); }
.actions { display: grid; grid-template-columns: 1.6fr 1fr; gap: 0.5rem; margin-top: auto; }
</style>
