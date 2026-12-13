import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { ProfileService } from '../application/profile.service';
import { ProgressService } from '../application/progress.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { AddWeightDto, LogWorkoutDto, UpdateProfileDto } from './dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService, private readonly profiles: ProfileService) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthUser) {
    return this.profiles.get(user.email);
  }

  @Patch('profile')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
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
}
