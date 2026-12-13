import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { CustomProgramService } from '../application/custom-program.service';
import { ProfileService } from '../application/profile.service';
import { ProgressService } from '../application/progress.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { AddWeightDto, LogWorkoutDto, UpdateProfileDto, UpdateWorkoutFeedbackDto } from './dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(
    private readonly progress: ProgressService,
    private readonly profiles: ProfileService,
    private readonly customPrograms: CustomProgramService,
  ) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthUser) {
    return this.profiles.get(user.email);
  }

  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    // Vérifie que le programme actif appartient bien à l'utilisateur.
    if (dto.activeCustomProgramId) await this.customPrograms.get(user.email, dto.activeCustomProgramId);
    return this.profiles.update(user.email, dto);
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

  @Post('workouts')
  logWorkout(@CurrentUser() user: AuthUser, @Body() dto: LogWorkoutDto) {
    return this.progress.logWorkout(user.email, dto);
  }

  @Get('workouts/:id/recap')
  recap(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.progress.recap(user.email, id);
  }

  @Patch('workouts/:id')
  updateFeedback(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateWorkoutFeedbackDto) {
    return this.progress.updateFeedback(user.email, id, dto);
  }
}
