import { Locale } from './locale';

/** Valeurs nutritionnelles. Pour un ingrédient : pour 100 g. */
export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export type IngredientSource = 'ciqual' | 'custom';

export interface Ingredient {
  id: string;
  name: string;
  /** Famille d'aliments (groupe Ciqual ou « Mes ingrédients »). */
  category: string;
  source: IngredientSource;
  ciqualCode: number | null;
  /** Propriétaire d'un ingrédient perso ; null pour la base partagée. */
  userEmail: string | null;
  per100g: Macros;
  /** Nom et famille en anglais (table Ciqual anglaise) ; absent pour un ingrédient perso. */
  english?: { name: string; category: string } | null;
}

/** Famille des ingrédients créés par l'utilisateur, dans chaque langue. */
export const CUSTOM_CATEGORY: Record<Locale, string> = { fr: 'Mes ingrédients', en: 'My ingredients', it: 'I miei ingredienti' };

/**
 * Ingrédient tel qu'affiché dans une langue. L'italien reprend l'anglais : Ciqual n'existe qu'en français et en anglais.
 * Un ingrédient perso garde le nom saisi par l'utilisateur.
 */
export function localizeIngredient({ english, ...ingredient }: Ingredient, locale: Locale): Ingredient {
  if (ingredient.source === 'custom') return { ...ingredient, category: CUSTOM_CATEGORY[locale] };
  if (locale === 'fr' || !english) return ingredient;
  return { ...ingredient, name: english.name, category: english.category };
}

export const RECIPE_CATEGORIES = ['petit-dejeuner', 'repas', 'collation', 'shaker', 'dessert'] as const;
export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number];

export interface RecipeItem {
  ingredientId: string;
  grams: number;
}

export interface Recipe {
  id?: string;
  userEmail: string;
  name: string;
  category: RecipeCategory;
  servings: number;
  prepMinutes: number | null;
  instructions: string;
  items: RecipeItem[];
}

export interface RecipeItemDetail extends RecipeItem {
  ingredient: Ingredient;
  macros: Macros;
}

/** Recette prête à afficher : ingrédients résolus et valeurs calculées. */
export interface RecipeDetail extends Omit<Recipe, 'items' | 'userEmail'> {
  items: RecipeItemDetail[];
  total: Macros;
  perServing: Macros;
}

export interface IngredientRepository {
  search(userEmail: string, query: string, limit: number): Promise<Ingredient[]>;
  /** Ingrédients visibles par l'utilisateur (base partagée + les siens). */
  findVisible(userEmail: string, ids: string[]): Promise<Ingredient[]>;
  findByCiqualCodes(codes: number[]): Promise<Ingredient[]>;
  findCustom(userEmail: string): Promise<Ingredient[]>;
  createCustom(ingredient: Omit<Ingredient, 'id' | 'source' | 'ciqualCode'> & { userEmail: string }): Promise<Ingredient>;
  isUsed(id: string): Promise<boolean>;
  deleteCustom(userEmail: string, id: string): Promise<boolean>;
}
export const INGREDIENT_REPOSITORY = Symbol('INGREDIENT_REPOSITORY');

export interface RecipeRepository {
  findByUser(userEmail: string): Promise<Recipe[]>;
  findOne(userEmail: string, id: string): Promise<Recipe | null>;
  save(recipe: Recipe): Promise<Recipe>;
  delete(userEmail: string, id: string): Promise<void>;
}
export const RECIPE_REPOSITORY = Symbol('RECIPE_REPOSITORY');

export const ZERO_MACROS: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

const round1 = (n: number) => Math.round(n * 10) / 10;
const mapMacros = (m: Macros, f: (n: number) => number): Macros => ({
  kcal: f(m.kcal), protein: f(m.protein), carbs: f(m.carbs), fat: f(m.fat), fiber: f(m.fiber),
});

/** Valeurs pour une quantité donnée à partir des valeurs pour 100 g. */
export function macrosForGrams(per100g: Macros, grams: number): Macros {
  return mapMacros(per100g, (n) => round1((n * grams) / 100));
}

export function sumMacros(list: Macros[]): Macros {
  const total = list.reduce<Macros>(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein, carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
    }),
    ZERO_MACROS,
  );
  return mapMacros(total, round1);
}

export function recipeNutrition(items: { grams: number; per100g: Macros }[], servings: number) {
  const total = sumMacros(items.map((i) => macrosForGrams(i.per100g, i.grams)));
  const perServing = mapMacros(total, (n) => round1(n / Math.max(1, servings)));
  return { total, perServing };
}

/** Texte de recherche : minuscules, sans accents ni ligatures, espaces normalisés. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

/**
 * Mots à chercher : normalisés, pluriel simple retiré (« épinards » trouve « Épinard, cru »).
 * La recherche se fait en « contient », donc un mot tronqué reste efficace.
 */
export function searchTerms(query: string): string[] {
  return normalizeSearch(query)
    .split(' ')
    .filter(Boolean)
    .slice(0, 6)
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w));
}

/** Ids d'ingrédients cités par la recette mais absents de la liste connue. */
export function unknownIngredientIds(items: RecipeItem[], knownIds: Set<string>): string[] {
  return [...new Set(items.map((i) => i.ingredientId).filter((id) => !knownIds.has(id)))];
}
