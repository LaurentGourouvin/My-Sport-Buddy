<script setup lang="ts">
import { ArrowLeft, BookmarkPlus, Clock, ListOrdered, Minus, Pencil, Plus, Trash2, Users, Wheat } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MacroSummary from '../components/MacroSummary.vue';
import PageHeader from '../components/PageHeader.vue';
import { api } from '../services/api';
import { categoryOf, divide, fmt, macrosFor, sum, type Recipe } from '../services/recipes';
import { useRecipesStore } from '../stores/recipes';

const route = useRoute();
const router = useRouter();
const store = useRecipesStore();
const ideaId = route.params.ideaId as string | undefined;

const recipe = ref<Recipe | null>(null);
const notFound = ref(false);
/** Nombre de portions affiché : ajuste les quantités pour cuisiner plus ou moins. */
const portions = ref(1);
const busy = ref(false);

onMounted(async () => {
  try {
    if (ideaId) {
      await store.load();
      recipe.value = store.ideas.find((i) => i.id === ideaId) ?? null;
    } else {
      recipe.value = await api<Recipe>(`/nutrition/recipes/${route.params.id}`);
    }
  } catch {
    recipe.value = null;
  }
  notFound.value = !recipe.value;
  portions.value = recipe.value?.servings ?? 1;
});

const factor = computed(() => (recipe.value ? portions.value / recipe.value.servings : 1));
const lines = computed(() =>
  (recipe.value?.items ?? []).map((i) => {
    const grams = Math.round(i.grams * factor.value);
    return { ...i, grams, macros: macrosFor(i.ingredient.per100g, grams) };
  }),
);
const total = computed(() => sum(lines.value.map((l) => l.macros)));
const perPortion = computed(() => divide(total.value, portions.value));
const steps = computed(() => (recipe.value?.instructions ?? '').split('\n').map((s) => s.trim()).filter(Boolean));

async function addToMine() {
  if (!recipe.value) return;
  busy.value = true;
  try {
    const saved = await store.copy(recipe.value);
    router.replace(`/nutrition/recettes/${saved.id}`);
  } finally {
    busy.value = false;
  }
}

async function remove() {
  if (!recipe.value?.id || !window.confirm(`Supprimer la recette « ${recipe.value.name} » ?`)) return;
  await store.remove(recipe.value.id);
  router.replace('/nutrition/recettes');
}
</script>

<template>
  <RouterLink to="/nutrition/recettes" class="back muted small"><ArrowLeft :size="16" /> Recettes</RouterLink>

  <div v-if="notFound" class="card empty"><p>Recette introuvable.</p></div>

  <template v-else-if="recipe">
    <PageHeader :eyebrow="ideaId ? 'Idée de recette' : categoryOf(recipe.category).label" :title="recipe.name">
      <template v-if="ideaId">
        <button class="btn" :disabled="busy" @click="addToMine"><BookmarkPlus :size="18" /> Ajouter à mes recettes</button>
      </template>
      <template v-else>
        <RouterLink :to="`/nutrition/recettes/${recipe.id}/modifier`" class="btn btn-ghost"><Pencil :size="16" /> Modifier</RouterLink>
        <button class="icon-btn" aria-label="Supprimer la recette" @click="remove"><Trash2 :size="16" /></button>
      </template>
    </PageHeader>

    <section class="card stack">
      <div class="row between wrap head">
        <div class="row meta muted small">
          <span class="row"><component :is="categoryOf(recipe.category).icon" :size="14" /> {{ categoryOf(recipe.category).label }}</span>
          <span v-if="recipe.prepMinutes" class="row"><Clock :size="14" /> {{ recipe.prepMinutes }} min</span>
        </div>
        <div class="portions">
          <Users :size="16" />
          <button aria-label="Moins de portions" @click="portions = Math.max(1, portions - 1)"><Minus :size="16" /></button>
          <span>{{ portions }} portion{{ portions > 1 ? 's' : '' }}</span>
          <button aria-label="Plus de portions" @click="portions = Math.min(20, portions + 1)"><Plus :size="16" /></button>
        </div>
      </div>
      <MacroSummary :macros="perPortion" :label="portions > 1 ? 'par portion' : ''" />
      <p v-if="portions > 1" class="muted small">Total : {{ fmt(total.kcal) }} kcal · {{ fmt(total.protein) }} g de protéines.</p>
    </section>

    <div class="grid grid-2 body">
      <section class="card">
        <div class="card-title"><Wheat :size="18" /><h2>Ingrédients</h2></div>
        <ul class="ing">
          <li v-for="l in lines" :key="l.ingredientId">
            <span class="g">{{ l.grams }} g</span>
            <span class="n">{{ l.ingredient.name }}</span>
            <span class="k muted small">{{ fmt(l.macros.kcal) }} kcal · {{ fmt(l.macros.protein) }} g P</span>
          </li>
        </ul>
        <p v-if="portions !== recipe.servings" class="notice small adj">Quantités ajustées pour {{ portions }} portion{{ portions > 1 ? 's' : '' }} (recette de base : {{ recipe.servings }}).</p>
      </section>

      <section v-if="steps.length" class="card">
        <div class="card-title"><ListOrdered :size="18" /><h2>Préparation</h2></div>
        <ol class="steps"><li v-for="(s, i) in steps" :key="i">{{ s }}</li></ol>
      </section>
    </div>

    <p class="muted source">Valeurs nutritionnelles : table Ciqual de l'Anses (pour les aliments de la base), estimations indicatives.</p>
  </template>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 0.3rem; margin-bottom: 0.75rem; }
.meta { gap: 0.9rem; }
.meta .row { gap: 0.3rem; }
.head { gap: 0.6rem; }
.portions { display: inline-flex; align-items: center; gap: 0.25rem; padding-left: 0.6rem; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--muted); }
.portions span { color: var(--text); font-weight: 700; font-size: 0.9rem; min-width: 5.5rem; text-align: center; }
.portions button { width: 40px; height: 40px; border: 0; background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
.body { margin-top: 0.75rem; align-items: start; }
.ing { list-style: none; margin: 0; padding: 0; }
.ing li { display: grid; grid-template-columns: 64px 1fr; gap: 0 0.6rem; padding: 0.55rem 0; border-bottom: 1px solid var(--surface-2); }
.ing li:last-child { border-bottom: 0; }
.g { font-family: var(--font-display); font-weight: 700; color: var(--accent); grid-row: span 2; font-size: 1.05rem; }
.n { font-weight: 500; line-height: 1.3; }
.adj { margin-top: 0.6rem; }
.steps { margin: 0; padding-left: 1.2rem; display: grid; gap: 0.6rem; }
.steps li::marker { color: var(--accent); font-family: var(--font-display); font-weight: 700; }
.source { font-size: 0.72rem; margin-top: 1rem; }
</style>
