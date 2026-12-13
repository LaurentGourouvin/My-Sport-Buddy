import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { RECIPE_CATEGORIES, type RecipeCategory } from '../../domain/recipe';

export class IngredientSearchDto {
  @IsOptional() @IsString() @MaxLength(80) q: string = '';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit: number = 30;
}

export class MacrosDto {
  @IsNumber() @Min(0) @Max(900) kcal!: number;
  @IsNumber() @Min(0) @Max(100) protein!: number;
  @IsNumber() @Min(0) @Max(100) carbs!: number;
  @IsNumber() @Min(0) @Max(100) fat!: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) fiber: number = 0;
}

export class CreateIngredientDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() @IsNotEmpty() @MaxLength(120) name!: string;
  @ValidateNested() @Type(() => MacrosDto) per100g!: MacrosDto;
}

export class RecipeItemDto {
  @IsUUID() ingredientId!: string;
  @IsNumber() @Min(1) @Max(5000) grams!: number;
}

export class RecipeDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() @IsNotEmpty() @MaxLength(80) name!: string;
  @IsIn(RECIPE_CATEGORIES) category!: RecipeCategory;
  @IsInt() @Min(1) @Max(20) servings!: number;
  @IsOptional() @IsInt() @Min(0) @Max(600) prepMinutes: number | null = null;
  @IsOptional() @IsString() @MaxLength(4000) instructions: string = '';
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => RecipeItemDto)
  items!: RecipeItemDto[];
}
