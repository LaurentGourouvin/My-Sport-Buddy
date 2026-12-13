<script setup lang="ts">
import { BookOpen, ChefHat, Clock, Lightbulb, Plus, Users } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import MacroSummary from '../components/MacroSummary.vue';
import NutritionTabs from '../components/NutritionTabs.vue';
import PageHeader from '../components/PageHeader.vue';
import { CATEGORIES, categoryOf, type RecipeCategory } from '../services/recipes';
import { useRecipesStore } from '../stores/recipes';

const store = useRecipesStore();
const filter = ref<RecipeCategory | ''>('');
const ready = ref(false);

onMounted(async () => {
  await store.load(true);
  ready.value = true;
});

const mine = computed(() => store.recipes.filter((r) => !filter.value || r.category === filter.value));
const usedCategories = computed(() => CATEGORIES.filter((c) => store.recipes.some((r) => r.category === c.id)));
</script>

<template>
  <PageHeader eyebrow="Prise de masse" title="Nutrition" subtitle="Tes recettes avec calories et protéines calculées.">
    <RouterLink to="/nutrition/recettes/nouvelle" class="btn"><Plus :size="18" /> Créer</RouterLink>
  </PageHeader>
  <NutritionTabs />

  <section class="stack" aria-labelledby="mine-title">
    <div class="row between">
      <h2 id="mine-title" class="row"><BookOpen :size="18" class="accent" /> Mes recettes</h2>
      <span class="muted small">{{ store.recipes.length }}</span>
    </div>

    <div v-if="usedCategories.length > 1" class="row wrap chips">
      <button class="chip" :class="{ on: !filter }" @click="filter = ''">Toutes</button>
      <button v-for="c in usedCategories" :key="c.id" class="chip" :class="{ on: filter === c.id }" @click="filter = c.id">
        <component :is="c.icon" :size="14" /> {{ c.label }}
      </button>
    </div>

    <div v-if="ready && !store.recipes.length" class="card empty">
      <ChefHat :size="36" />
      <p>Pas encore de recette.<br />Crée la tienne, ou copie une idée ci-dessous puis adapte les quantités.</p>
      <RouterLink to="/nutrition/recettes/nouvelle" class="btn"><Plus :size="18" /> Créer ma recette</RouterLink>
    </div>

    <div class="grid grid-2">
      <RouterLink v-for="r in mine" :key="r.id" :to="`/nutrition/recettes/${r.id}`" class="card recipe">
        <div class="row between">
          <span class="chip chip-accent"><component :is="categoryOf(r.category).icon" :size="14" /> {{ categoryOf(r.category).label }}</span>
          <span class="muted small row meta">
            <template v-if="r.prepMinutes"><Clock :size="14" /> {{ r.prepMinutes }} min</template>
            <template v-if="r.servings > 1"><Users :size="14" /> {{ r.servings }}</template>
          </span>
        </div>
        <h3>{{ r.name }}</h3>
        <MacroSummary :macros="r.perServing" :label="r.servings > 1 ? 'par portion' : ''" compact />
      </RouterLink>
    </div>
  </section>

  <section class="stack ideas" aria-labelledby="ideas-title">
    <div>
      <h2 id="ideas-title" class="row"><Lightbulb :size="18" class="accent" /> Idées pour démarrer</h2>
      <p class="muted small">Des bases simples pour la prise de masse. Ouvre-en une et ajoute-la à tes recettes pour l'adapter.</p>
    </div>
    <div class="grid grid-2">
      <RouterLink v-for="r in store.ideas" :key="r.id" :to="`/nutrition/recettes/idee/${r.id}`" class="card recipe idea">
        <div class="row between">
          <span class="chip"><component :is="categoryOf(r.category).icon" :size="14" /> {{ categoryOf(r.category).label }}</span>
          <span class="muted small row meta">
            <template v-if="r.prepMinutes"><Clock :size="14" /> {{ r.prepMinutes }} min</template>
            <template v-if="r.servings > 1"><Users :size="14" /> {{ r.servings }}</template>
          </span>
        </div>
        <h3>{{ r.name }}</h3>
        <MacroSummary :macros="r.perServing" :label="r.servings > 1 ? 'par portion' : ''" compact />
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
h2.row { gap: 0.5rem; }
.accent { color: var(--accent); }
.chips { gap: 0.35rem; }
.recipe { display: grid; gap: 0.6rem; color: var(--text); }
.recipe:hover { border-color: var(--accent); }
.recipe h3 { font-size: 1.15rem; }
.meta { gap: 0.3rem; }
.idea { background: color-mix(in srgb, var(--surface) 70%, var(--bg)); }
.ideas { margin-top: 2rem; }
</style>
