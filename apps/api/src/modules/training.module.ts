import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogService } from '../application/catalog.service';
import { CustomProgramService } from '../application/custom-program.service';
import { DemoDataService } from '../application/demo-data.service';
import { DevController } from '../presentation/dev.controller';
import { CUSTOM_PROGRAM_REPOSITORY } from '../domain/custom-program';
import { CustomProgramController } from '../presentation/custom-program.controller';
import { NutritionService } from '../application/nutrition.service';
import { ProfileService } from '../application/profile.service';
import { ProgressionService } from '../application/progression.service';
import { ProgressService } from '../application/progress.service';
import { WEIGHT_REPOSITORY, WORKOUT_LOG_REPOSITORY } from '../domain/progress';
import { USER_PROFILE_REPOSITORY } from '../domain/user';
import { CustomProgramEntity, EncouragementEntity, UserProfileEntity, WeightEntryEntity, WorkoutLogEntity } from '../infrastructure/persistence/entities';
import { EncouragementSeeder } from '../infrastructure/persistence/encouragement-seeder';
import { ENCOURAGEMENT_REPOSITORY } from '../domain/encouragement';
import {
  TypeOrmCustomProgramRepository, TypeOrmEncouragementRepository, TypeOrmUserProfileRepository, TypeOrmWeightRepository, TypeOrmWorkoutLogRepository,
} from '../infrastructure/persistence/repositories';
import { CatalogController } from '../presentation/catalog.controller';
import { NutritionController } from '../presentation/nutrition.controller';
import { ProgressController } from '../presentation/progress.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserProfileEntity, WeightEntryEntity, WorkoutLogEntity, CustomProgramEntity, EncouragementEntity])],
  controllers: [CatalogController, NutritionController, ProgressController, CustomProgramController, DevController],
  providers: [
    CatalogService, NutritionService, ProfileService, ProgressService, ProgressionService, CustomProgramService, DemoDataService, EncouragementSeeder,
    { provide: ENCOURAGEMENT_REPOSITORY, useClass: TypeOrmEncouragementRepository },
    { provide: CUSTOM_PROGRAM_REPOSITORY, useClass: TypeOrmCustomProgramRepository },
    { provide: WEIGHT_REPOSITORY, useClass: TypeOrmWeightRepository },
    { provide: WORKOUT_LOG_REPOSITORY, useClass: TypeOrmWorkoutLogRepository },
    { provide: USER_PROFILE_REPOSITORY, useClass: TypeOrmUserProfileRepository },
  ],
})
export class TrainingModule {}
