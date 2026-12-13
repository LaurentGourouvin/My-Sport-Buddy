// Recettes et ingrédients : miroir de apps/api/src/domain/recipe.ts + calculs côté écran.
import { Coffee, CupSoda, Apple, IceCreamCone, UtensilsCrossed } from '@lucide/vue';
import type { Component } from 'vue';
import { formatNumber, i18n } from '../i18n';

export interface Macros { kcal: number; protein: number; carbs: number; fat: number; fiber: number }
export interface Ingredient {
  id: string; name: string; category: string; source: 'ciqual' | 'custom';
  ciqualCode: number | null; userEmail: string | null; per100g: Macros;
}
export type RecipeCategory = 'petit-dejeuner' | 'repas' | 'collation' | 'shaker' | 'dessert';
export interface RecipeItem { ingredientId: string; grams: number }
export interface RecipeItemDetail extends RecipeItem { ingredient: Ingredient; macros: Macros }
export interface Recipe {
  id?: string; name: string; category: RecipeCategory; servings: number; prepMinutes: number | null;
  instructions: string; items: RecipeItemDetail[]; total: Macros; perServing: Macros;
}
export interface CommonIngredients { mine: Ingredient[]; common: Ingredient[]; source: { label: string; licence: string } }

/** Types de recette ; le libellé est dans recipes.category.<id> des traductions. */
export const CATEGORIES: { id: RecipeCategory; icon: Component }[] = [
  { id: 'petit-dejeuner', icon: Coffee },
  { id: 'repas', icon: UtensilsCrossed },
  { id: 'collation', icon: Apple },
  { id: 'shaker', icon: CupSoda },
  { id: 'dessert', icon: IceCreamCone },
];
export const categoryOf = (id: RecipeCategory) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[1];
export const categoryLabel = (id: RecipeCategory) => i18n.global.t(`recipes.category.${categoryOf(id).id}`);

const round1 = (n: number) => Math.round(n * 10) / 10;
export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

export function macrosFor(per100g: Macros, grams: number): Macros {
  const f = (n: number) => round1((n * (grams || 0)) / 100);
  return { kcal: f(per100g.kcal), protein: f(per100g.protein), carbs: f(per100g.carbs), fat: f(per100g.fat), fiber: f(per100g.fiber) };
}

export function sum(list: Macros[]): Macros {
  const t = list.reduce<Macros>((a, m) => ({
    kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat, fiber: a.fiber + m.fiber,
  }), ZERO);
  return { kcal: round1(t.kcal), protein: round1(t.protein), carbs: round1(t.carbs), fat: round1(t.fat), fiber: round1(t.fiber) };
}

export function divide(m: Macros, by: number): Macros {
  const d = Math.max(1, by);
  return { kcal: round1(m.kcal / d), protein: round1(m.protein / d), carbs: round1(m.carbs / d), fat: round1(m.fat / d), fiber: round1(m.fiber / d) };
}

/** Part de chaque macro dans les calories (protéines/glucides 4 kcal/g, lipides 9 kcal/g). */
export function energySplit(m: Macros) {
  const p = m.protein * 4, c = m.carbs * 4, f = m.fat * 9;
  const t = p + c + f || 1;
  return { protein: Math.round((p / t) * 100), carbs: Math.round((c / t) * 100), fat: Math.round((f / t) * 100) };
}

/** Valeur nutritionnelle : entier au-delà de 100, sinon une décimale au plus, au format de la langue. */
export const fmt = (n: number) => formatNumber(n, n >= 100 ? 0 : 1);
/** « 520 kcal · 32 g prot. » */
export const kcalProt = (m: Macros) => i18n.global.t('recipes.kcalProt', { kcal: fmt(m.kcal), protein: fmt(m.protein) });
