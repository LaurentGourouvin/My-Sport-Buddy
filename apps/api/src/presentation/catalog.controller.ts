import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CatalogService } from '../application/catalog.service';
import { ProfileService } from '../application/profile.service';
import { Locale } from '../domain/locale';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { Lang } from './locale.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class CatalogController {
  constructor(private readonly catalog: CatalogService, private readonly profiles: ProfileService) {}

  @Get('exercises')
  list(
    @Lang() locale: Locale,
    @Query('muscle') muscle?: string,
    @Query('category') category?: string,
    @Query('discipline') discipline?: string,
  ) {
    return this.catalog.listExercises(locale, { muscle, category, discipline });
  }

  @Get('exercises/:id')
  get(@Lang() locale: Locale, @Param('id') id: string) {
    return this.catalog.getExercise(locale, id);
  }

  @Get('muscles')
  muscles() {
    return this.catalog.listMuscles();
  }

  @Get('programs')
  programs(@Lang() locale: Locale) {
    return this.catalog.listPhases(locale);
  }

  @Get('program-templates')
  templates(@Lang() locale: Locale) {
    return this.catalog.listTemplates(locale);
  }

  /** Phase en cours de chaque plan intégré (salle, élastiques). */
  @Get('programs/current')
  current(@CurrentUser() user: AuthUser, @Lang() locale: Locale) {
    return this.profiles.currentPhases(user.email, locale);
  }
}
