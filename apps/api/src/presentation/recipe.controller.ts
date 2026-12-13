import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { RecipeService } from '../application/recipe.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { CreateIngredientDto, IngredientSearchDto, RecipeDto } from './dto/nutrition.dto';

@Controller('nutrition/ingredients')
@UseGuards(JwtAuthGuard)
export class IngredientController {
  constructor(private readonly recipes: RecipeService) {}

  @Get()
  search(@CurrentUser() user: AuthUser, @Query() q: IngredientSearchDto) {
    return this.recipes.searchIngredients(user.email, q.q, q.limit);
  }

  /** Raccourcis : mes ingrédients perso + aliments courants. */
  @Get('common')
  common(@CurrentUser() user: AuthUser) {
    return this.recipes.commonIngredients(user.email);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateIngredientDto) {
    return this.recipes.createIngredient(user.email, dto);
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
  list(@CurrentUser() user: AuthUser) {
    return this.recipes.list(user.email);
  }

  @Get('ideas')
  ideas() {
    return this.recipes.ideas();
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.recipes.get(user.email, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: RecipeDto) {
    return this.recipes.create(user.email, dto);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RecipeDto) {
    return this.recipes.update(user.email, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.recipes.remove(user.email, id);
  }
}
