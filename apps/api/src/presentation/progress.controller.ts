import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CustomProgramService } from '../application/custom-program.service';
import { ProfileService } from '../application/profile.service';
import { ProgressionService } from '../application/progression.service';
import { ProgressService } from '../application/progress.service';
import { Locale } from '../domain/locale';
import { isBuiltInPlan } from '../domain/schedule';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { Lang } from './locale.decorator';
import { AddWeightDto, LogWorkoutDto, StartPlanPhaseDto, UpdateProfileDto, UpdateWorkoutFeedbackDto, UpdateWorkoutSetsDto, WorkoutHistoryQueryDto, WorkoutTargetsQueryDto, WrappedQueryDto } from './dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(
    private readonly progress: ProgressService,
    private readonly progression: ProgressionService,
    private readonly profiles: ProfileService,
    private readonly customPrograms: CustomProgramService,
  ) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthUser) {
    return this.profiles.get(user.email);
  }

  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    // Vérifie que les programmes suivis appartiennent bien à l'utilisateur.
    for (const id of dto.programIds ?? []) if (!isBuiltInPlan(id)) await this.customPrograms.get(user.email, id);
    return this.profiles.update(user.email, dto);
  }

  /** Passer à une phase du plan 12 mois (avant la date, ou retour en arrière). */
  @Put('profile/phase')
  startPhase(@CurrentUser() user: AuthUser, @Body() dto: StartPlanPhaseDto, @Lang() locale: Locale) {
    return this.profiles.startPhase(user.email, dto.planId, dto.phaseId, locale);
  }

  @Get('weights')
  weights(@CurrentUser() user: AuthUser) {
    return this.progress.weightHistory(user.email);
  }

  @Post('weights')
  addWeight(@CurrentUser() user: AuthUser, @Body() dto: AddWeightDto) {
    return this.progress.addWeight(user.email, dto.date, dto.weightKg);
  }

  @Get('workouts')
  workouts(@CurrentUser() user: AuthUser) {
    return this.progress.workoutHistory(user.email);
  }

  @Get('workouts/history')
  history(@CurrentUser() user: AuthUser, @Query() q: WorkoutHistoryQueryDto) {
    return this.progress.historyPage(user.email, q.month, q.page);
  }

  /** Surcharge progressive : objectif série par série pour la prochaine séance. */
  @Get('workouts/targets')
  targets(@CurrentUser() user: AuthUser, @Query() q: WorkoutTargetsQueryDto) {
    return this.progression.targets(user.email, q.workout, q.swaps);
  }

  @Get('gamification')
  gamification(@CurrentUser() user: AuthUser) {
    return this.progress.gamification(user.email);
  }

  @Get('gamification/wrapped')
  wrapped(@CurrentUser() user: AuthUser, @Query() q: WrappedQueryDto) {
    return this.progress.wrapped(user.email, q.month);
  }

  @Post('workouts')
  logWorkout(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Body() dto: LogWorkoutDto) {
    return this.progress.logWorkout(user, locale, dto);
  }

  @Get('workouts/:id/recap')
  recap(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Param('id', ParseUUIDPipe) id: string) {
    return this.progress.recap(user, locale, id);
  }

  /** Corriger après coup les charges (ou la résistance d'un élastique) et les reps d'une séance faite. */
  @Patch('workouts/:id/sets')
  updateSets(@CurrentUser() user: AuthUser, @Lang() locale: Locale, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateWorkoutSetsDto) {
    return this.progress.updateSets(user, locale, id, dto.sets);
  }

  @Patch('workouts/:id')
  updateFeedback(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateWorkoutFeedbackDto) {
    return this.progress.updateFeedback(user.email, id, dto);
  }
}
