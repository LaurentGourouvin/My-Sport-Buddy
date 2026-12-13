import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, IsNull, Repository } from 'typeorm';
import { Ingredient, IngredientRepository, normalizeSearch, Recipe, RecipeRepository, searchTerms } from '../../domain/recipe';
import { IngredientEntity, RecipeEntity, RecipeItemEntity } from './nutrition.entities';

const toIngredient = (e: IngredientEntity): Ingredient => ({
  id: e.id,
  name: e.name,
  category: e.category,
  source: e.ciqualCode === null ? 'custom' : 'ciqual',
  ciqualCode: e.ciqualCode,
  userEmail: e.userEmail,
  per100g: { kcal: e.kcal, protein: e.protein, carbs: e.carbs, fat: e.fat, fiber: e.fiber },
  english: e.nameEn ? { name: e.nameEn, category: e.categoryEn ?? e.category } : null,
});

@Injectable()
export class TypeOrmIngredientRepository implements IngredientRepository {
  constructor(
    @InjectRepository(IngredientEntity) private readonly repo: Repository<IngredientEntity>,
    @InjectRepository(RecipeItemEntity) private readonly items: Repository<RecipeItemEntity>,
  ) {}

  async search(userEmail: string, query: string, limit: number): Promise<Ingredient[]> {
    const words = searchTerms(query);
    const qb = this.repo
      .createQueryBuilder('i')
      .where(new Brackets((b) => b.where('i.userEmail IS NULL').orWhere('i.userEmail = :userEmail', { userEmail })));
    words.forEach((w, n) => qb.andWhere(`i.searchName LIKE :w${n}`, { [`w${n}`]: `%${w.replace(/[%_]/g, '')}%` }));
    const rows = await qb
      // Mes ingrédients d'abord, puis les noms qui commencent par la recherche, puis les plus courts.
      .orderBy('CASE WHEN i.userEmail IS NULL THEN 1 ELSE 0 END', 'ASC')
      .addOrderBy('CASE WHEN i.searchName LIKE :prefix THEN 0 ELSE 1 END', 'ASC')
      .addOrderBy('LENGTH(i.name)', 'ASC')
      .setParameter('prefix', `${words[0] ?? ''}%`)
      .limit(limit)
      .getMany();
    return rows.map(toIngredient);
  }

  async findVisible(userEmail: string, ids: string[]): Promise<Ingredient[]> {
    if (!ids.length) return [];
    const rows = await this.repo.find({
      where: [
        { id: In(ids), userEmail: IsNull() },
        { id: In(ids), userEmail },
      ],
    });
    return rows.map(toIngredient);
  }

  async findByCiqualCodes(codes: number[]): Promise<Ingredient[]> {
    if (!codes.length) return [];
    return (await this.repo.find({ where: { ciqualCode: In(codes) } })).map(toIngredient);
  }

  async findCustom(userEmail: string): Promise<Ingredient[]> {
    return (await this.repo.find({ where: { userEmail }, order: { name: 'ASC' } })).map(toIngredient);
  }

  async createCustom(i: Omit<Ingredient, 'id' | 'source' | 'ciqualCode'> & { userEmail: string }): Promise<Ingredient> {
    const saved = await this.repo.save(
      this.repo.create({
        userEmail: i.userEmail, ciqualCode: null, name: i.name, searchName: normalizeSearch(i.name), category: i.category,
        ...i.per100g,
      }),
    );
    return toIngredient(saved);
  }

  async isUsed(id: string): Promise<boolean> {
    return (await this.items.count({ where: { ingredientId: id } })) > 0;
  }

  async deleteCustom(userEmail: string, id: string): Promise<boolean> {
    const res = await this.repo.delete({ id, userEmail });
    return (res.affected ?? 0) > 0;
  }
}

const toRecipe = (e: RecipeEntity): Recipe => ({
  id: e.id,
  userEmail: e.userEmail,
  name: e.name,
  category: e.category,
  servings: e.servings,
  prepMinutes: e.prepMinutes,
  instructions: e.instructions,
  items: [...(e.items ?? [])].sort((a, b) => a.position - b.position).map((i) => ({ ingredientId: i.ingredientId, grams: i.grams })),
});

@Injectable()
export class TypeOrmRecipeRepository implements RecipeRepository {
  constructor(
    @InjectRepository(RecipeEntity) private readonly repo: Repository<RecipeEntity>,
    @InjectRepository(RecipeItemEntity) private readonly items: Repository<RecipeItemEntity>,
  ) {}

  async findByUser(userEmail: string): Promise<Recipe[]> {
    return (await this.repo.find({ where: { userEmail }, order: { updatedAt: 'DESC' } })).map(toRecipe);
  }

  async findOne(userEmail: string, id: string): Promise<Recipe | null> {
    const e = await this.repo.findOne({ where: { userEmail, id } });
    return e ? toRecipe(e) : null;
  }

  async save(recipe: Recipe): Promise<Recipe> {
    return this.repo.manager.transaction(async (m) => {
      // Les lignes sont remplacées en bloc : plus simple et fiable que de les comparer une à une.
      if (recipe.id) await m.delete(RecipeItemEntity, { recipe: { id: recipe.id } });
      const entity = m.create(RecipeEntity, {
        id: recipe.id,
        userEmail: recipe.userEmail,
        name: recipe.name,
        category: recipe.category,
        servings: recipe.servings,
        prepMinutes: recipe.prepMinutes,
        instructions: recipe.instructions,
        items: recipe.items.map((i, position) => m.create(RecipeItemEntity, { ingredientId: i.ingredientId, grams: i.grams, position })),
      });
      const saved = await m.save(entity);
      return toRecipe((await m.findOne(RecipeEntity, { where: { id: saved.id } }))!);
    });
  }

  async delete(userEmail: string, id: string): Promise<void> {
    await this.repo.delete({ userEmail, id });
  }
}
