import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Locale } from '../domain/locale';
import {
  CUSTOM_CATEGORY, Ingredient, INGREDIENT_REPOSITORY, IngredientRepository, localizeIngredient, Macros, macrosForGrams, Recipe,
  RECIPE_REPOSITORY, RecipeDetail, recipeNutrition, RecipeRepository, unknownIngredientIds,
} from '../domain/recipe';
import { CIQUAL_LICENCE, CIQUAL_SOURCE } from '../infrastructure/data/ciqual.data';
import { contentFor } from '../infrastructure/data/content';
import { COMMON_CIQUAL_CODES } from '../infrastructure/data/recipe-ideas.data';

export type RecipeInput = Omit<Recipe, 'id' | 'userEmail'>;
export interface CustomIngredientInput { name: string; per100g: Macros }

@Injectable()
export class RecipeService {
  constructor(
    @Inject(RECIPE_REPOSITORY) private readonly recipes: RecipeRepository,
    @Inject(INGREDIENT_REPOSITORY) private readonly ingredients: IngredientRepository,
  ) {}

  // --- Ingrédients ---

  async searchIngredients(email: string, locale: Locale, query: string, limit = 30): Promise<Ingredient[]> {
    return (await this.ingredients.search(email, query, limit)).map((i) => localizeIngredient(i, locale));
  }

  async commonIngredients(email: string, locale: Locale) {
    const [common, mine] = await Promise.all([
      this.ingredients.findByCiqualCodes(COMMON_CIQUAL_CODES),
      this.ingredients.findCustom(email),
    ]);
    const order = new Map(COMMON_CIQUAL_CODES.map((c, i) => [c, i]));
    common.sort((a, b) => (order.get(a.ciqualCode!) ?? 0) - (order.get(b.ciqualCode!) ?? 0));
    const localize = (list: Ingredient[]) => list.map((i) => localizeIngredient(i, locale));
    return { mine: localize(mine), common: localize(common), source: { label: CIQUAL_SOURCE, licence: CIQUAL_LICENCE } };
  }

  async createIngredient(email: string, locale: Locale, input: CustomIngredientInput): Promise<Ingredient> {
    const { protein, carbs, fat } = input.per100g;
    if (protein + carbs + fat > 100) throw new BadRequestException('Protéines + glucides + lipides dépassent 100 g pour 100 g.');
    const created = await this.ingredients.createCustom({ ...input, name: input.name.trim(), category: CUSTOM_CATEGORY.fr, userEmail: email });
    return localizeIngredient(created, locale);
  }

  async deleteIngredient(email: string, id: string): Promise<void> {
    const own = (await this.ingredients.findCustom(email)).find((i) => i.id === id);
    if (!own) throw new NotFoundException('Ingrédient introuvable');
    if (await this.ingredients.isUsed(id)) throw new ConflictException('Cet ingrédient est utilisé dans une recette.');
    await this.ingredients.deleteCustom(email, id);
  }

  // --- Recettes ---

  async list(email: string, locale: Locale): Promise<RecipeDetail[]> {
    const list = await this.recipes.findByUser(email);
    const ingredients = await this.loadIngredients(email, locale, list.flatMap((r) => r.items.map((i) => i.ingredientId)));
    return list.map((r) => this.detail(r, ingredients));
  }

  async get(email: string, locale: Locale, id: string): Promise<RecipeDetail> {
    const recipe = await this.findOwn(email, id);
    return this.detail(recipe, await this.loadIngredients(email, locale, recipe.items.map((i) => i.ingredientId)));
  }

  async create(email: string, locale: Locale, input: RecipeInput): Promise<RecipeDetail> {
    await this.validate(email, input);
    const saved = await this.recipes.save({ ...input, userEmail: email });
    return this.get(email, locale, saved.id!);
  }

  async update(email: string, locale: Locale, id: string, input: RecipeInput): Promise<RecipeDetail> {
    await this.findOwn(email, id);
    await this.validate(email, input);
    await this.recipes.save({ ...input, id, userEmail: email });
    return this.get(email, locale, id);
  }

  async remove(email: string, id: string): Promise<void> {
    await this.findOwn(email, id);
    await this.recipes.delete(email, id);
  }

  private async findOwn(email: string, id: string): Promise<Recipe> {
    const recipe = await this.recipes.findOne(email, id);
    if (!recipe) throw new NotFoundException('Recette introuvable');
    return recipe;
  }

  /** Idées de recettes de départ, avec ingrédients résolus pour pouvoir les copier. */
  async ideas(locale: Locale): Promise<RecipeDetail[]> {
    const { ideas } = contentFor(locale);
    const codes = [...new Set(ideas.flatMap((r) => r.items.map((i) => i.ciqualCode)))];
    const found = (await this.ingredients.findByCiqualCodes(codes)).map((i) => localizeIngredient(i, locale));
    const byCode = new Map(found.map((i) => [i.ciqualCode!, i]));
    const byId = new Map(found.map((i) => [i.id, i]));
    return ideas.map((idea) => {
      const items = idea.items
        .filter((i) => byCode.has(i.ciqualCode))
        .map((i) => ({ ingredientId: byCode.get(i.ciqualCode)!.id, grams: i.grams }));
      return { ...this.detail({ ...idea, userEmail: '', items }, byId), id: idea.id };
    });
  }

  private async loadIngredients(email: string, locale: Locale, ids: string[]): Promise<Map<string, Ingredient>> {
    const found = await this.ingredients.findVisible(email, [...new Set(ids)]);
    return new Map(found.map((i) => [i.id, localizeIngredient(i, locale)]));
  }

  private detail(recipe: Recipe, ingredients: Map<string, Ingredient>): RecipeDetail {
    const items = recipe.items
      .filter((i) => ingredients.has(i.ingredientId))
      .map((i) => {
        const ingredient = ingredients.get(i.ingredientId)!;
        return { ...i, ingredient, macros: macrosForGrams(ingredient.per100g, i.grams) };
      });
    const { total, perServing } = recipeNutrition(
      items.map((i) => ({ grams: i.grams, per100g: i.ingredient.per100g })),
      recipe.servings,
    );
    const { userEmail: _owner, ...rest } = recipe;
    return { ...rest, items, total, perServing };
  }

  private async validate(email: string, input: RecipeInput): Promise<void> {
    const ids = input.items.map((i) => i.ingredientId);
    const known = new Set((await this.ingredients.findVisible(email, ids)).map((i) => i.id));
    const unknown = unknownIngredientIds(input.items, known);
    if (unknown.length) throw new BadRequestException(`Ingrédients inconnus : ${unknown.join(', ')}`);
  }
}
