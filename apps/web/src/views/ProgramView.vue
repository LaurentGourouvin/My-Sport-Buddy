<script setup lang="ts">
import { CalendarRange, Check, Copy, LayoutGrid, Pencil, Plus, Star, Trash2 } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import GoalIcon from '../components/GoalIcon.vue';
import PageHeader from '../components/PageHeader.vue';
import TemplateCard from '../components/TemplateCard.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { GOALS } from '../services/catalog';
import type { ProgramTemplate } from '../services/types';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

type Tab = 'catalog' | 'mine' | 'base';
const route = useRoute();
const router = useRouter();
const t = useTrainingStore();
const programs = useProgramsStore();
const tab = ref<Tab>((route.query.onglet as Tab) || 'mine');
const goal = ref('');
const busy = ref(false);
const flash = ref('');

onMounted(async () => {
  await Promise.all([t.loadCatalog(), t.loadDashboard(), programs.load()]);
  if (!route.query.onglet && !programs.custom.length) tab.value = 'catalog';
});

const activeId = computed(() => t.profile?.activeCustomProgramId ?? null);
const myPrograms = computed(() =>
  [...programs.custom].sort((a, b) => Number(b.id === activeId.value) - Number(a.id === activeId.value)),
);
const templates = computed(() => t.templates.filter((x) => !goal.value || x.goal === goal.value));

function setTab(next: Tab) {
  tab.value = next;
  router.replace({ query: { onglet: next } });
}
async function activate(id: string | null) {
  await t.saveProfile({ activeCustomProgramId: id });
}
async function remove(id: string, name: string) {
  if (window.confirm(`Supprimer le programme « ${name} » ?`)) await programs.remove(id);
  await t.loadDashboard();
}
/** Copie le modèle dans « Mes programmes » et l'active : un seul clic. */
async function choose(tpl: ProgramTemplate) {
  busy.value = true;
  try {
    const saved = await programs.save({ name: tpl.name, description: tpl.summary, workouts: JSON.parse(JSON.stringify(tpl.workouts)) });
    await activate(saved.id!);
    flash.value = `« ${tpl.name} » est maintenant ton programme actif.`;
    setTab('mine');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <PageHeader eyebrow="Entraînement" title="Programmes" subtitle="Choisis un programme tout prêt selon ton objectif, ou construis le tien.">
    <RouterLink to="/programme/nouveau" class="btn"><Plus :size="18" /> Créer</RouterLink>
  </PageHeader>

  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'catalog'" :class="{ on: tab === 'catalog' }" @click="setTab('catalog')">
      <LayoutGrid :size="16" /> Catalogue
    </button>
    <button role="tab" :aria-selected="tab === 'mine'" :class="{ on: tab === 'mine' }" @click="setTab('mine')">
      <Star :size="16" /> Mes programmes <span class="count">{{ programs.custom.length }}</span>
    </button>
    <button role="tab" :aria-selected="tab === 'base'" :class="{ on: tab === 'base' }" @click="setTab('base')">
      <CalendarRange :size="16" /> Plan 12 mois
    </button>
  </div>

  <p v-if="flash && tab === 'mine'" class="notice flash"><Check :size="16" /> {{ flash }}</p>

  <!-- Catalogue -->
  <template v-if="tab === 'catalog'">
    <p class="muted question">Quel est ton objectif ?</p>
    <div class="goals">
      <button class="goal" :class="{ on: !goal }" @click="goal = ''"><LayoutGrid :size="20" /><span>Tout voir</span></button>
      <button v-for="g in GOALS" :key="g.id" class="goal" :class="{ on: goal === g.id }" @click="goal = g.id">
        <GoalIcon :goal="g.id" :size="20" /><span>{{ g.label }}</span>
      </button>
    </div>
    <div class="grid grid-2">
      <TemplateCard
        v-for="tpl in templates" :key="tpl.id" :template="tpl" :busy="busy"
        @choose="choose(tpl)" @customize="router.push(`/programme/nouveau?modele=${tpl.id}`)"
      />
    </div>
  </template>

  <!-- Programmes perso -->
  <div v-else-if="tab === 'mine'" class="stack">
    <div v-if="!programs.custom.length" class="card empty">
      <Star :size="36" />
      <p>Tu n'as pas encore de programme.<br />Le plus simple : choisis-en un dans le catalogue.</p>
      <div class="row wrap" style="justify-content: center">
        <button class="btn" @click="setTab('catalog')"><LayoutGrid :size="18" /> Voir le catalogue</button>
        <RouterLink to="/programme/nouveau" class="btn btn-ghost"><Plus :size="18" /> Partir de zéro</RouterLink>
      </div>
    </div>
    <article v-for="p in myPrograms" :key="p.id" class="card prog" :class="{ active: activeId === p.id }">
      <header class="row between wrap">
        <div>
          <span v-if="activeId === p.id" class="chip chip-accent"><Check :size="14" /> Programme actif</span>
          <h2>{{ p.name }}</h2>
          <p v-if="p.description" class="muted small">{{ p.description }}</p>
        </div>
        <div class="row">
          <button v-if="activeId !== p.id" class="btn btn-sm" @click="activate(p.id!)">Activer</button>
          <button v-else class="btn btn-ghost btn-sm" @click="activate(null)">Revenir au plan 12 mois</button>
          <RouterLink :to="`/programme/${p.id}/modifier`" class="icon-btn" aria-label="Modifier"><Pencil :size="16" /></RouterLink>
          <button class="icon-btn" aria-label="Supprimer" @click="remove(p.id!, p.name)"><Trash2 :size="16" /></button>
        </div>
      </header>
      <div class="workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${p.id}/${w.id}`" class="w">
          <strong>{{ w.name }}</strong>
          <span class="muted small">{{ w.exercises.length }} exos · ~{{ estimateMinutes(w) }} min</span>
        </RouterLink>
      </div>
    </article>
  </div>

  <!-- Plan intégré -->
  <div v-else class="stack">
    <article v-for="p in t.phases" :key="p.id" class="card prog" :class="{ active: !activeId && p.id === t.currentPhase?.id }">
      <header class="row between wrap">
        <div>
          <span class="eyebrow">Mois {{ p.startMonth }}<template v-if="p.endMonth !== p.startMonth"> à {{ p.endMonth }}</template> · {{ p.sessionsPerWeek }} séances / sem.</span>
          <h2>{{ p.name }}</h2>
        </div>
        <div class="row">
          <span v-if="p.id === t.currentPhase?.id" class="chip chip-accent">En cours</span>
          <RouterLink :to="`/programme/nouveau?depuis=${p.id}`" class="btn btn-ghost btn-sm"><Copy :size="15" /> L'adapter</RouterLink>
        </div>
      </header>
      <p class="muted">{{ p.summary }}</p>
      <p class="notice small">{{ p.progression }}</p>
      <div class="workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${BASE_PROGRAM_ID}/${w.id}`" class="w">
          <strong>{{ w.name }}</strong>
          <span class="muted small">{{ w.exercises.length }} exos · ~{{ estimateMinutes(w) }} min</span>
        </RouterLink>
      </div>
    </article>
  </div>
</template>

<style scoped>
.tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.3rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
.tabs button {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-height: 42px; border: 0; border-radius: 10px;
  background: transparent; color: var(--muted); font: inherit; font-weight: 600; font-size: 0.82rem; cursor: pointer; padding: 0 0.3rem; white-space: nowrap;
}
.tabs button.on { background: var(--surface-2); color: var(--text); }
.count { font-size: 0.72rem; background: var(--bg); padding: 0 0.4rem; border-radius: 999px; }
@media (max-width: 480px) { .tabs button svg { display: none; } }
@media (min-width: 720px) { .tabs { width: 620px; } .tabs button { font-size: 0.92rem; } }
.flash { margin-bottom: 1rem; }
.question { font-weight: 600; margin-bottom: 0.5rem; }
.goals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.45rem; margin-bottom: 1rem; }
@media (min-width: 720px) { .goals { grid-template-columns: repeat(4, 1fr); } }
.goal {
  display: flex; align-items: center; gap: 0.55rem; min-height: 50px; padding: 0 0.8rem; border-radius: 14px; cursor: pointer;
  background: var(--surface); border: 1px solid var(--border); color: var(--text); font: inherit; font-weight: 600; font-size: 0.88rem; text-align: left;
}
.goal svg { color: var(--accent); flex: none; }
.goal.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); }
.prog { display: grid; gap: 0.75rem; }
.prog.active { border-color: var(--accent); }
.prog h2 { margin-top: 0.3rem; }
.workouts { display: grid; gap: 0.5rem; }
@media (min-width: 720px) { .workouts { grid-template-columns: repeat(2, 1fr); } }
.w { display: grid; gap: 0.1rem; padding: 0.8rem 0.9rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); color: var(--text); }
.w:hover { border-color: var(--accent); }
</style>
