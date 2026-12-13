import { test } from 'node:test';
import assert from 'node:assert/strict';
import { macrosForGrams, normalizeSearch, recipeNutrition, searchTerms, unknownIngredientIds } from './recipe';
import { CIQUAL_FOODS } from '../infrastructure/data/ciqual.data';
import { COMMON_CIQUAL_CODES, RECIPE_IDEAS } from '../infrastructure/data/recipe-ideas.data';

const oats = { kcal: 369, protein: 10.6, carbs: 57.7, fat: 7.8, fiber: 11.2 };
const milk = { kcal: 47.5, protein: 3.5, carbs: 4.8, fat: 1.6, fiber: 0 };

test('macros scale with grams', () => {
  assert.deepEqual(macrosForGrams(oats, 50), { kcal: 184.5, protein: 5.3, carbs: 28.9, fat: 3.9, fiber: 5.6 });
  assert.equal(macrosForGrams(oats, 0).kcal, 0);
});

test('recipe total and per serving', () => {
  const { total, perServing } = recipeNutrition([{ grams: 80, per100g: oats }, { grams: 250, per100g: milk }], 2);
  assert.equal(total.kcal, 295.2 + 118.8);
  assert.equal(total.protein, 8.5 + 8.8);
  assert.equal(perServing.kcal, 207);
  assert.equal(perServing.protein, 8.7);
});

test('servings below 1 do not divide by zero', () => {
  assert.equal(recipeNutrition([{ grams: 100, per100g: oats }], 0).perServing.kcal, 369);
});

test('search text ignores accents, case and ligatures', () => {
  assert.equal(normalizeSearch('Œuf, Blanc (BLANC d’œuf)'), 'oeuf blanc blanc d oeuf');
  assert.equal(normalizeSearch('Épinard  cru'), 'epinard cru');
});

test('search terms drop simple plurals', () => {
  assert.deepEqual(searchTerms('Épinards frais'), ['epinard', 'frai']);
  assert.deepEqual(searchTerms('choux riz'), ['chou', 'riz']);
});

test('unknown ingredient ids are reported once', () => {
  assert.deepEqual(unknownIngredientIds([{ ingredientId: 'a', grams: 1 }, { ingredientId: 'b', grams: 1 }, { ingredientId: 'b', grams: 2 }], new Set(['a'])), ['b']);
});

test('Ciqual data is loaded and sane', () => {
  assert.ok(CIQUAL_FOODS.length > 3000);
  for (const f of CIQUAL_FOODS) {
    assert.ok(f.name.length > 0);
    assert.ok(f.kcal >= 0 && f.kcal <= 900, `${f.code} kcal`);
    assert.ok(f.protein + f.carbs + f.fat <= 101, `${f.code} macros`);
  }
});

test('common ingredients and recipe ideas reference existing Ciqual codes', () => {
  const codes = new Set(CIQUAL_FOODS.map((f) => f.code));
  for (const c of COMMON_CIQUAL_CODES) assert.ok(codes.has(c), `common ${c}`);
  for (const r of RECIPE_IDEAS) for (const i of r.items) assert.ok(codes.has(i.ciqualCode), `${r.id} ${i.ciqualCode}`);
});
