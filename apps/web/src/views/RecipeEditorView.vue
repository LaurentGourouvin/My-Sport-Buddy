<script setup lang="ts">
import { Clock, Minus, Plus, Save, Trash2, Users, Wheat } from '@lucide/vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import IngredientPicker from '../components/IngredientPicker.vue';
import MacroSummary from '../components/MacroSummary.vue';
import PageHeader from '../components/PageHeader.vue';
import { api } from '../services/api';
import { CATEGORIES, divide, fmt, macrosFor, sum, type Ingredient, type Recipe, type RecipeCategory } from '../services/recipes';
import { useRecipesStore } from '../stores/recipes';

const route = useRoute();
const router = useRouter();
const store = useRecipesStore();
const editId = route.params.id as string | undefined;

interface Line { ingredient: Ingredient; grams: number }
const form = reactive({
  name: '',
  category: 'repas' as RecipeCategory,
  servings: 1,
  prepMinutes: null as number | null,
  instructions: '',
  lines: [] as Line[],
});
const picker = ref(false);
const error = ref('');
const saving = ref(false);

function fill(r: Recipe) {
  Object.assign(form, {
    name: r.name, category: r.category, servings: r.servings, prepMinutes: r.prepMinutes, instructions: r.instructions,
    lines: r.items.map((i) => ({ ingredient: i.ingredient, grams: i.grams })),
  });
}

onMounted(async () => {
  if (editId) fill(await api<Recipe>(`/nutrition/recipes/${editId}`));
  else if (route.query.idee) {
    await store.load();
    const idea = store.ideas.find((i) => i.id === route.query.idee);
    if (idea) fill(idea);
  }
});

const total = computed(() => sum(form.lines.map((l) => macrosFor(l.ingredient.per100g, l.grams))));
const perServing = computed(() => divide(total.value, form.servings));

function add(ingredient: Ingredient, grams: number) {
  const existing = form.lines.find((l) => l.ingredient.id === ingredient.id);
  if (existing) existing.grams += grams;
  else form.lines.push({ ingredient, grams });
  picker.value = false;
}

function problem(): string {
  if (!form.name.trim()) return 'Donne un nom à ta recette.';
  if (!form.lines.length) return 'Ajoute au moins un ingrédient.';
  if (form.lines.some((l) => !l.grams || l.grams <= 0)) return 'Chaque ingrédient doit avoir un poids en grammes.';
  return '';
}

async function save() {
  error.value = problem();
  if (error.value) return;
  saving.value = true;
  try {
    const saved = await store.save(
      {
        name: form.name.trim(), category: form.category, servings: form.servings,
        prepMinutes: form.prepMinutes || null, instructions: form.instructions.trim(),
        items: form.lines.map((l) => ({ ingredientId: l.ingredient.id, grams: Math.round(l.grams) })),
      },
      editId,
    );
    router.replace(`/nutrition/recettes/${saved.id}`);
  } catch (e) {
    error.value = 'Enregistrement impossible. Vérifie les champs.';
    console.error(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <PageHeader eyebrow="Recette" :title="editId ? 'Modifier la recette' : 'Nouvelle recette'" back="/nutrition/recettes" />

  <!-- 1. L'essentiel -->
  <section class="card stack">
    <div><label for="rname">Nom</label><input id="rname" v-model="form.name" maxlength="80" placeholder="Ex. Bowl poulet riz" /></div>
    <div>
      <p id="cat-label" class="field-label">Type</p>
      <div class="row wrap cats" role="group" aria-labelledby="cat-label">
        <button v-for="c in CATEGORIES" :key="c.id" type="button" class="chip" :class="{ on: form.category === c.id }" @click="form.category = c.id">
          <component :is="c.icon" :size="14" /> {{ c.label }}
        </button>
      </div>
    </div>
    <div class="grid-2x">
      <div>
        <p id="serv-label" class="field-label"><Users :size="12" /> Portions</p>
        <div class="stepper" role="group" aria-labelledby="serv-label">
          <button type="button" aria-label="Moins de portions" @click="form.servings = Math.max(1, form.servings - 1)"><Minus :size="16" /></button>
          <span>{{ form.servings }}</span>
          <button type="button" aria-label="Plus de portions" @click="form.servings = Math.min(20, form.servings + 1)"><Plus :size="16" /></button>
        </div>
      </div>
      <div>
        <label for="prep"><Clock :size="12" /> Préparation (min)</label>
        <input id="prep" v-model.number="form.prepMinutes" type="number" inputmode="numeric" min="0" max="600" placeholder="15" />
      </div>
    </div>
  </section>

  <!-- 2. Ingrédients -->
  <section class="card stack">
    <div class="card-title"><Wheat :size="18" /><h2>Ingrédients</h2><span class="muted small count">{{ form.lines.length }}</span></div>
    <p v-if="!form.lines.length" class="muted small">
      Cherche un aliment (base Ciqual, plus de 3 000 aliments) et indique son poids. Les calories et protéines se calculent toutes seules.
    </p>
    <ul class="lines">
      <li v-for="(l, i) in form.lines" :key="l.ingredient.id" class="line">
        <div class="lname">
          <strong>{{ l.ingredient.name }}</strong>
          <span class="muted small">{{ fmt(macrosFor(l.ingredient.per100g, l.grams).kcal) }} kcal · {{ fmt(macrosFor(l.ingredient.per100g, l.grams).protein) }} g prot.</span>
        </div>
        <div class="lgrams">
          <input v-model.number="l.grams" type="number" inputmode="numeric" min="1" max="5000" :aria-label="`Poids de ${l.ingredient.name} en grammes`" />
          <span>g</span>
        </div>
        <button type="button" class="icon-btn" :aria-label="`Retirer ${l.ingredient.name}`" @click="form.lines.splice(i, 1)"><Trash2 :size="16" /></button>
      </li>
    </ul>
    <button type="button" class="btn btn-ghost btn-block" @click="picker = true"><Plus :size="18" /> Ajouter un ingrédient</button>
  </section>

  <!-- 3. Préparation -->
  <section class="card stack">
    <div><label for="steps">Étapes (une par ligne, optionnel)</label>
      <textarea id="steps" v-model="form.instructions" maxlength="4000" rows="5" placeholder="Cuire le riz.&#10;Saisir le poulet 6 min…" />
    </div>
  </section>

  <p v-if="error" class="notice err">{{ error }}</p>

  <!-- Résumé toujours visible -->
  <div class="savebar">
    <MacroSummary :macros="perServing" :label="form.servings > 1 ? 'par portion' : ''" compact class="sum" />
    <div class="actions">
      <RouterLink :to="editId ? `/nutrition/recettes/${editId}` : '/nutrition/recettes'" class="btn btn-ghost">Annuler</RouterLink>
      <button class="btn" :disabled="saving" @click="save"><Save :size="18" /> Enregistrer</button>
    </div>
  </div>

  <IngredientPicker v-if="picker" @pick="add" @close="picker = false" />
</template>

<style scoped>
.card { margin-bottom: 0.9rem; }
.cats { gap: 0.35rem; }
.cats .chip { min-height: 38px; padding: 0 0.85rem; }
.grid-2x { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
label, .field-label { display: flex; align-items: center; gap: 0.25rem; }
.field-label { font-size: 0.8rem; font-weight: 600; color: var(--muted); margin-bottom: 0.3rem; }
.stepper { display: flex; align-items: center; justify-content: space-between; height: 46px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg); }
.stepper button { width: 44px; height: 100%; border: 0; background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
.stepper span { font-family: var(--font-display); font-weight: 700; font-size: 1.2rem; }
.card-title { margin-bottom: 0; }
.count { margin-left: auto; }
.lines { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
.line { display: grid; grid-template-columns: 1fr 92px 40px; gap: 0.5rem; align-items: center; background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.6rem 0.6rem 0.6rem 0.8rem; }
.lname { display: grid; min-width: 0; }
.lname strong { font-weight: 600; font-size: 0.92rem; line-height: 1.3; }
.lgrams { position: relative; }
.lgrams input { min-height: 42px; padding: 0 1.6rem 0 0.6rem; text-align: right; font-weight: 700; }
.lgrams span { position: absolute; right: 0.6rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 0.85rem; }
.err { margin-bottom: 1rem; }
.savebar {
  position: sticky; bottom: calc(var(--nav-h) + 0.5rem); z-index: 5; display: grid; gap: 0.6rem;
  padding: 0.75rem; border-radius: var(--radius); background: color-mix(in srgb, var(--surface) 94%, transparent); backdrop-filter: blur(10px); border: 1px solid var(--border);
}
.actions { display: grid; grid-template-columns: 1fr 2fr; gap: 0.5rem; }
@media (min-width: 1024px) {
  .savebar { bottom: 1rem; grid-template-columns: 1fr auto; align-items: center; }
  .actions { grid-template-columns: auto auto; }
}
</style>
