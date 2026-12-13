import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { RecipeService } from '../application/recipe.service';
import { Locale } from '../domain/locale';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { Lang } from './locale.decorator';
import { CreateIngredientDto, IngredientSearchDto, RecipeDto } from './dto/nutrition.dto';

@Controller('nutrition/ingredients')
@UseGuards(JwtAuthGuard)
export class IngredientController {
  constructor(private readonly recipes: RecipeService) {}

  @Get()
  search(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Query() q: IngredientSearchDto) {
    return this.recipes.searchIngredients(user.email, locale, q.q, q.limit);
  }

  /** Raccourcis : mes ingrédients perso + aliments courants. */
  @Get('common')
  common(@CurrentUser() user: AuthUser, @Lang() locale: Locale) {
    return this.recipes.commonIngredients(user.email, locale);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Body() dto: CreateIngredientDto) {
    return this.recipes.createIngredient(user.email, locale, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.recipes.deleteIngredient(user.email, id);
  }
}

@Controller('nutrition/recipes')
@UseGuards(JwtAuthGuard)
export class RecipeController {
  constructor(private readonly recipes: RecipeService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Lang() locale: Locale) {
    return this.recipes.list(user.email, locale);
  }

  @Get('ideas')
  ideas(@Lang() locale: Locale) {
    return this.recipes.ideas(locale);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Param('id', ParseUUIDPipe) id: string) {
    return this.recipes.get(user.email, locale, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Body() dto: RecipeDto) {
    return this.recipes.create(user.email, locale, dto);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RecipeDto) {
    return this.recipes.update(user.email, locale, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.recipes.remove(user.email, id);
  }
}
