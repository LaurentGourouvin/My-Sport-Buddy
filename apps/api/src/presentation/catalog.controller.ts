import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CatalogService } from '../application/catalog.service';
import { ProfileService } from '../application/profile.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class CatalogController {
  constructor(private readonly catalog: CatalogService, private readonly profiles: ProfileService) {}

  @Get('exercises')
  list(@Query('muscle') muscle?: string, @Query('category') category?: string, @Query('discipline') discipline?: string) {
    return this.catalog.listExercises({ muscle, category, discipline });
  }

  @Get('exercises/:id')
  get(@Param('id') id: string) {
    return this.catalog.getExercise(id);
  }

  @Get('muscles')
  muscles() {
    return this.catalog.listMuscles();
  }

  @Get('programs')
  programs() {
    return this.catalog.listPhases();
  }

  @Get('program-templates')
  templates() {
    return this.catalog.listTemplates();
  }

  @Get('programs/current')
  current(@CurrentUser() user: AuthUser) {
    return this.profiles.currentPhase(user.email);
  }
}
