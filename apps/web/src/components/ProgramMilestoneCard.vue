<script setup lang="ts">
import { Flag, LayoutGrid, RotateCcw, Target, TimerReset, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useActiveProgram } from '../composables/useActiveProgram';
import { shouldRemind } from '../services/milestone';
import { useProgramsStore } from '../stores/programs';

/** Rappel de fin de programme / de phase : prévient 10 jours avant, propose la suite, ne touche jamais à l'historique. */
const props = defineProps<{ always?: boolean }>();
const programs = useProgramsStore();
const { active, milestone } = useActiveProgram();
const busy = ref(false);

const storageKey = computed(() => (active.value && milestone.value ? `reprise.milestone.${active.value.programId}.${milestone.value.endDate}` : ''));
const snoozedUntil = ref(0);
const snoozed = computed(() => {
  if (!storageKey.value) return false;
  return Math.max(snoozedUntil.value, Number(localStorage.getItem(storageKey.value) ?? 0)) > Date.now();
});
const visible = computed(() => shouldRemind(milestone.value) && (props.always || !snoozed.value));
const ended = computed(() => (milestone.value?.daysLeft ?? 1) < 0);
const endLabel = computed(() =>
  milestone.value ? new Date(`${milestone.value.endDate}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '',
);
const title = computed(() => {
  const m = milestone.value;
  if (!m) return '';
  const what = m.kind === 'phase' ? 'Fin de phase' : m.kind === 'plan' ? 'Fin du plan 12 mois' : 'Fin du programme';
  if (ended.value) return `${what} : c'est terminé !`;
  if (m.daysLeft === 0) return `${what} aujourd'hui`;
  return `${what} dans ${m.daysLeft} jour${m.daysLeft > 1 ? 's' : ''}`;
});

function snooze() {
  const until = Date.now() + 3 * 86400000;
  localStorage.setItem(storageKey.value, String(until));
  snoozedUntil.value = until;
}
async function extend(weeks: number) {
  const p = active.value?.program;
  if (!p) return;
  busy.value = true;
  try {
    await programs.save({ ...p, durationWeeks: (p.durationWeeks ?? 0) + weeks });
  } finally {
    busy.value = false;
  }
}
async function restart() {
  const p = active.value?.program;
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
  <section v-if="visible && milestone && active" class="card milestone" :class="{ ended }" aria-live="polite">
    <header class="row between">
      <div class="row head"><Flag :size="20" /><h2>{{ title }}</h2></div>
      <button v-if="!always" class="icon-btn" aria-label="Me le rappeler dans 3 jours" title="Me le rappeler dans 3 jours" @click="snooze"><X :size="16" /></button>
    </header>
    <p class="muted">
      <template v-if="milestone.kind === 'phase'">
        « {{ active.name }} » se termine le {{ endLabel }}. Ensuite : <strong>{{ milestone.nextName }}</strong>, qui démarre toute seule.
        C'est le bon moment pour faire le point sur tes charges et ton poids.
      </template>
      <template v-else>
        « {{ active.name }} » {{ ended ? 's\'est terminé' : 'se termine' }} le {{ endLabel }} (semaine {{ milestone.week }} / {{ milestone.totalWeeks }}).
        Choisis la suite : tes séances, records et stats restent dans Progrès quoi que tu fasses.
      </template>
    </p>
    <div class="row wrap actions">
      <template v-if="active.custom">
        <button class="btn btn-sm" :disabled="busy" @click="extend(4)"><TimerReset :size="16" /> Prolonger de 4 semaines</button>
        <button class="btn btn-ghost btn-sm" :disabled="busy" @click="restart"><RotateCcw :size="16" /> Refaire un cycle</button>
      </template>
      <RouterLink v-else to="/programme?onglet=base" class="btn btn-sm">Voir la phase suivante</RouterLink>
      <RouterLink to="/programme?onglet=catalog" class="btn btn-ghost btn-sm"><LayoutGrid :size="16" /> Changer de programme</RouterLink>
      <RouterLink to="/reglages" class="btn btn-ghost btn-sm"><Target :size="16" /> Revoir mes objectifs</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.milestone { display: grid; gap: 0.6rem; border-color: color-mix(in srgb, var(--accent) 60%, var(--border)); background: color-mix(in srgb, var(--accent) 8%, var(--surface)); margin-bottom: 1rem; }
.milestone.ended { border-color: var(--accent); }
.head { gap: 0.5rem; }
.head svg { color: var(--accent); }
.actions { gap: 0.45rem; }
</style>
