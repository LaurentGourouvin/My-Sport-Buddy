import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecipeService } from '../application/recipe.service';
import { INGREDIENT_REPOSITORY, RECIPE_REPOSITORY } from '../domain/recipe';
import { IngredientSeeder } from '../infrastructure/persistence/ingredient-seeder';
import { NUTRITION_ENTITIES } from '../infrastructure/persistence/nutrition.entities';
import { TypeOrmIngredientRepository, TypeOrmRecipeRepository } from '../infrastructure/persistence/nutrition.repositories';
import { IngredientController, RecipeController } from '../presentation/recipe.controller';

/** Recettes et base d'ingrédients (Ciqual). Les objectifs et conseils restent dans TrainingModule. */
@Module({
  imports: [TypeOrmModule.forFeature(NUTRITION_ENTITIES)],
  controllers: [IngredientController, RecipeController],
  providers: [
    RecipeService,
    IngredientSeeder,
    { provide: INGREDIENT_REPOSITORY, useClass: TypeOrmIngredientRepository },
    { provide: RECIPE_REPOSITORY, useClass: TypeOrmRecipeRepository },
  ],
})
export class NutritionModule {}
