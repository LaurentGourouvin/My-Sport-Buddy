import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogService } from '../application/catalog.service';
import { NutritionService } from '../application/nutrition.service';
import { ProfileService } from '../application/profile.service';
import { ProgressService } from '../application/progress.service';
import { WEIGHT_REPOSITORY, WORKOUT_LOG_REPOSITORY } from '../domain/progress';
import { USER_PROFILE_REPOSITORY } from '../domain/user';
import { UserProfileEntity, WeightEntryEntity, WorkoutLogEntity } from '../infrastructure/persistence/entities';
import {
  TypeOrmUserProfileRepository, TypeOrmWeightRepository, TypeOrmWorkoutLogRepository,
} from '../infrastructure/persistence/repositories';
import { CatalogController } from '../presentation/catalog.controller';
import { NutritionController } from '../presentation/nutrition.controller';
import { ProgressController } from '../presentation/progress.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserProfileEntity, WeightEntryEntity, WorkoutLogEntity])],
  controllers: [CatalogController, NutritionController, ProgressController],
  providers: [
    CatalogService, NutritionService, ProfileService, ProgressService,
    { provide: WEIGHT_REPOSITORY, useClass: TypeOrmWeightRepository },
    { provide: WORKOUT_LOG_REPOSITORY, useClass: TypeOrmWorkoutLogRepository },
    { provide: USER_PROFILE_REPOSITORY, useClass: TypeOrmUserProfileRepository },
  ],
})
export class TrainingModule {}
