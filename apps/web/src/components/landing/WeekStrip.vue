<script setup lang="ts">
import { formatDate } from '../../i18n';
import { addDays, startOfWeek } from '../../services/schedule';

/** Semaine type pour la page d'accueil : séances A/B/C en rotation, jours de repos. */
const PLAN = ['A', null, 'B', null, 'C', null, null] as const;
const DONE = 2; // lundi et mercredi faits
const monday = startOfWeek(new Date());
const days = PLAN.map((session, i) => ({
  letter: formatDate(addDays(monday, i), { weekday: 'narrow' }),
  session,
  done: i < DONE * 2 && session !== null,
  today: i === DONE * 2,
}));
</script>

<template>
  <ol class="week" aria-hidden="true">
    <li v-for="(d, i) in days" :key="i" :class="{ today: d.today, done: d.done, rest: !d.session }">
      <span class="day">{{ d.letter }}</span>
      <span class="pill">{{ d.session ?? '·' }}</span>
    </li>
  </ol>
</template>

<style scoped>
.week { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.3rem; }
li { display: grid; justify-items: center; gap: 0.35rem; }
.day { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; }
.pill { display: grid; place-items: center; width: 100%; max-width: 38px; aspect-ratio: 1; border-radius: 10px;
  background: var(--surface-2); font-family: var(--font-display); font-weight: 600; }
.done .pill { background: color-mix(in srgb, var(--accent) 22%, transparent); color: var(--accent-text); }
.today .pill { background: var(--gradient); color: var(--on-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent); }
.rest .pill { color: var(--muted); }
</style>
