import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../services/api';
import type { CommonIngredients, Ingredient, Macros, Recipe, RecipeCategory, RecipeItem } from '../services/recipes';

export interface RecipeInput {
  name: string; category: RecipeCategory; servings: number; prepMinutes: number | null; instructions: string; items: RecipeItem[];
}

export const useRecipesStore = defineStore('recipes', () => {
  const recipes = ref<Recipe[]>([]);
  const ideas = ref<Recipe[]>([]);
  const shortcuts = ref<CommonIngredients | null>(null);
  const loaded = ref(false);

  async function load(force = false) {
    if (loaded.value && !force) return;
    [recipes.value, ideas.value] = await Promise.all([api<Recipe[]>('/nutrition/recipes'), api<Recipe[]>('/nutrition/recipes/ideas')]);
    loaded.value = true;
  }

  async function save(input: RecipeInput, id?: string): Promise<Recipe> {
    const body = JSON.stringify(input);
    const saved = id
      ? await api<Recipe>(`/nutrition/recipes/${id}`, { method: 'PUT', body })
      : await api<Recipe>('/nutrition/recipes', { method: 'POST', body });
    await load(true);
    return saved;
  }

  async function remove(id: string) {
    await api(`/nutrition/recipes/${id}`, { method: 'DELETE' });
    await load(true);
  }

  /** Copie une idée (ou une recette) dans mes recettes. */
  function copy(r: Recipe, name = r.name): Promise<Recipe> {
    return save({
      name, category: r.category, servings: r.servings, prepMinutes: r.prepMinutes, instructions: r.instructions,
      items: r.items.map((i) => ({ ingredientId: i.ingredientId, grams: i.grams })),
    });
  }

  async function loadShortcuts(force = false) {
    if (shortcuts.value && !force) return shortcuts.value;
    shortcuts.value = await api<CommonIngredients>('/nutrition/ingredients/common');
    return shortcuts.value;
  }

  function search(q: string) {
    return api<Ingredient[]>(`/nutrition/ingredients?q=${encodeURIComponent(q)}&limit=30`);
  }

  async function createIngredient(name: string, per100g: Macros): Promise<Ingredient> {
    const created = await api<Ingredient>('/nutrition/ingredients', { method: 'POST', body: JSON.stringify({ name, per100g }) });
    await loadShortcuts(true);
    return created;
  }

  return { recipes, ideas, shortcuts, loaded, load, save, remove, copy, loadShortcuts, search, createIngredient };
});
