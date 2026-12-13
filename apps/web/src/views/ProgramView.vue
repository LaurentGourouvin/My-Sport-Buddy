<script setup lang="ts">
import { CalendarRange, Check, Copy, Pencil, Plus, Star, Trash2 } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import { estimateMinutes } from '../composables/useActiveProgram';
import { formatRest } from '../services/format';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

const t = useTrainingStore();
const programs = useProgramsStore();
const tab = ref<'mine' | 'base'>('mine');

onMounted(async () => {
  await Promise.all([t.loadCatalog(), t.loadDashboard(), programs.load()]);
  if (!programs.custom.length) tab.value = 'base';
});

const activeId = computed(() => t.profile?.activeCustomProgramId ?? null);

async function activate(id: string | null) {
  await t.saveProfile({ activeCustomProgramId: id });
}
async function remove(id: string, name: string) {
  if (window.confirm(`Supprimer le programme « ${name} » ?`)) await programs.remove(id);
  await t.loadDashboard();
}
</script>

<template>
  <PageHeader eyebrow="Entraînement" title="Programmes" subtitle="Suis le plan sur 12 mois, ou crée tes propres séances.">
    <RouterLink to="/programme/nouveau" class="btn"><Plus :size="18" /> Créer</RouterLink>
  </PageHeader>

  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'mine'" :class="{ on: tab === 'mine' }" @click="tab = 'mine'">
      <Star :size="16" /> Mes programmes <span class="count">{{ programs.custom.length }}</span>
    </button>
    <button role="tab" :aria-selected="tab === 'base'" :class="{ on: tab === 'base' }" @click="tab = 'base'">
      <CalendarRange :size="16" /> Plan 12 mois
    </button>
  </div>

  <!-- Programmes perso -->
  <div v-if="tab === 'mine'" class="stack">
    <div v-if="!programs.custom.length" class="card empty">
      <Star :size="36" />
      <p>Tu n'as pas encore de programme perso.<br />Pars de zéro ou personnalise une phase du plan 12 mois.</p>
      <RouterLink to="/programme/nouveau" class="btn"><Plus :size="18" /> Créer mon programme</RouterLink>
    </div>
    <article v-for="p in programs.custom" :key="p.id" class="card prog" :class="{ active: activeId === p.id }">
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
          <RouterLink :to="`/programme/nouveau?depuis=${p.id}`" class="btn btn-ghost btn-sm"><Copy :size="15" /> Personnaliser</RouterLink>
        </div>
      </header>
      <p class="muted">{{ p.summary }}</p>
      <p class="notice small">{{ p.progression }}</p>
      <div class="workouts">
        <RouterLink v-for="w in p.workouts" :key="w.id" :to="`/seance/${BASE_PROGRAM_ID}/${w.id}`" class="w">
          <strong>{{ w.name }}</strong>
          <span class="muted small">{{ w.exercises.length }} exos · ~{{ estimateMinutes(w) }} min · repos {{ formatRest(w.exercises[0]?.restSeconds ?? 0) }}</span>
        </RouterLink>
      </div>
    </article>
  </div>
</template>

<style scoped>
.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.35rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
.tabs button {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: 42px; border: 0; border-radius: 10px;
  background: transparent; color: var(--muted); font: inherit; font-weight: 600; font-size: 0.9rem; white-space: nowrap; cursor: pointer;
}
.tabs button.on { background: var(--surface-2); color: var(--text); }
.count { font-size: 0.75rem; background: var(--bg); padding: 0 0.45rem; border-radius: 999px; }
@media (min-width: 720px) { .tabs { width: 420px; } }
.prog { display: grid; gap: 0.75rem; }
.prog.active { border-color: var(--accent); }
.prog h2 { margin-top: 0.3rem; }
.workouts { display: grid; gap: 0.5rem; }
@media (min-width: 720px) { .workouts { grid-template-columns: repeat(2, 1fr); } }
.w { display: grid; gap: 0.1rem; padding: 0.8rem 0.9rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); color: var(--text); }
.w:hover { border-color: var(--accent); }
</style>
