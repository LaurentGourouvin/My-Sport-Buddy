import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsObject, IsNotEmpty, MaxLength, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested, Matches,
} from 'class-validator';
import { ActivityLevel, NutritionGoal } from '../../domain/nutrition';
import { NextTime } from '../../domain/progress';
import { BUILT_IN_PLAN_IDS, MAX_FOLLOWED_PROGRAMS } from '../../domain/schedule';

/** Plan 12 mois intégré (`base`, `base-elastiques`) ou UUID d'un programme perso. */
const PROGRAM_ID = `(${BUILT_IN_PLAN_IDS.join('|')}|[\\da-f]{8}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{12})`;
const FOLLOWED_PROGRAM_ID = new RegExp(`^${PROGRAM_ID}$`, 'i');
/** Séance d'un programme : `programId/workoutId`. */
const WORKOUT_KEY = new RegExp(`^${PROGRAM_ID}\\/[\\w-]{1,40}$`, 'i');
import { PHOTO_POSES, PhotoPose } from '../../domain/body';

export class AddWeightDto {
  @IsDateString() date!: string;
  @IsNumber() @Min(30) @Max(250) weightKg!: number;
}

export class SetLogDto {
  @IsString() exerciseId!: string;
  @IsInt() @Min(0) setIndex!: number;
  @IsInt() @Min(0) @Max(200) reps!: number;
  @IsNumber() @Min(0) @Max(1000) weightKg!: number;
  @IsOptional() @IsInt() @Min(1) @Max(20) superset?: number;
}

export class LogWorkoutDto {
  @IsDateString() date!: string;
  @IsString() @MaxLength(100) workoutId!: string;
  @IsOptional() @IsString() @MaxLength(80) workoutName?: string;
  /** Une séance sans aucune série n'est pas enregistrée (rien à célébrer). */
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => SetLogDto) sets!: SetLogDto[];
  @IsOptional() @IsDateString() startedAt?: string;
  @IsOptional() @IsInt() @Min(0) @Max(6 * 3600) durationSeconds?: number;
  @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsIn(['augmenter la charge', 'plus de reps', 'garder pareil', 'alléger']) nextTime?: NextTime;
  @IsOptional() @IsString() @MaxLength(1000) comment?: string;
}

export class SetEditDto {
  @IsString() @MaxLength(60) exerciseId!: string;
  @IsInt() @Min(0) @Max(50) setIndex!: number;
  @IsInt() @Min(0) @Max(200) reps!: number;
  @IsNumber() @Min(0) @Max(1000) weightKg!: number;
}

/** Corrections de séries d'une séance déjà enregistrée. */
export class UpdateWorkoutSetsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => SetEditDto) sets!: SetEditDto[];
}

export class WorkoutHistoryQueryDto {
  @IsOptional() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) page?: number;
}

export class WorkoutTargetsQueryDto {
  /** `base/<séance>`, `base-elastiques/<séance>` ou `<uuid du programme perso>/<séance>`. */
  @Matches(WORKOUT_KEY) workout!: string;
  /** Exercices remplacés pour cette séance : `<position>:<id>` séparés par des virgules (ex. `0:band-row,3:push-up`). */
  @IsOptional() @Matches(/^\d{1,2}:[a-z\d-]{1,60}(,\d{1,2}:[a-z\d-]{1,60}){0,29}$/) swaps?: string;
}

export class WrappedQueryDto {
  @IsOptional() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month?: string;
}

export class UpdateWorkoutFeedbackDto {
  @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsIn(['augmenter la charge', 'plus de reps', 'garder pareil', 'alléger']) nextTime?: NextTime;
  @IsOptional() @IsString() @MaxLength(1000) comment?: string;
}

export class UpdateProfileDto {
  @IsOptional() @IsInt() @Min(120) @Max(230) heightCm?: number;
  @IsOptional() @IsInt() @Min(1920) @Max(2015) birthYear?: number;
  @IsOptional() @IsIn(['male', 'female']) sex?: 'male' | 'female';
  @IsOptional() @IsDateString() programStartDate?: string;
  @IsOptional() @IsNumber() @Min(40) @Max(200) targetWeightKg?: number;
  /** Programmes suivis (`base` ou id d'un programme perso de l'utilisateur, vérifié par le contrôleur). */
  @IsOptional() @IsArray() @ArrayMaxSize(MAX_FOLLOWED_PROGRAMS) @Matches(FOLLOWED_PROGRAM_ID, { each: true }) programIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  trainingDays?: number[];
  /** Validé finement par sanitizeWeekPlan / sanitizeDayPlan. */
  @IsOptional() @IsObject() weekPlan?: Record<string, string[]>;
  @IsOptional() @IsObject() dayPlan?: Record<string, string[]>;
  @IsOptional() @IsString() @MaxLength(40) firstName?: string | null;
  @IsOptional() @IsIn(['sedentary', 'light', 'moderate', 'high']) activityLevel?: ActivityLevel;
  @IsOptional() @IsIn(['bulk', 'maintain', 'cut']) nutritionGoal?: NutritionGoal;
  /** Horodatages posés par le client ; null (accepté par IsOptional) relance l'accueil ou la visite. */
  @IsOptional() @IsDateString() onboardedAt?: string | null;
  @IsOptional() @IsDateString() tourDoneAt?: string | null;
  /** HH:MM ; null coupe les rappels. */
  @IsOptional() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) reminderTime?: string | null;
  /** Fuseau IANA (vérifié par ProfileService). */
  @IsOptional() @IsString() @MaxLength(64) timeZone?: string;
  /** Validé finement par sanitizeIncrements. */
  @IsOptional() @IsObject() loadIncrements?: Record<string, number>;
  /** Charges notées à l'avance (nettoyées par sanitizePlannedLoads). */
  @IsOptional() @IsObject() plannedLoads?: Record<string, Record<string, (number | null)[]>>;
  /** Reps notées à l'avance (nettoyées par sanitizePlannedReps). */
  @IsOptional() @IsObject() plannedReps?: Record<string, Record<string, (number | null)[]>>;
}

/** Commencer une phase d'un plan intégré aujourd'hui. */
export class StartPlanPhaseDto {
  @IsIn(BUILT_IN_PLAN_IDS) planId!: string;
  @IsString() @MaxLength(60) phaseId!: string;
}

export class PushSubscribeDto {
  @IsString() @MaxLength(1000) @Matches(/^https:\/\//) endpoint!: string;
  @IsString() @MaxLength(200) p256dh!: string;
  @IsString() @MaxLength(100) auth!: string;
}

export class PushUnsubscribeDto {
  @IsString() @MaxLength(1000) endpoint!: string;
}

export class NutritionQueryDto {
  @Type(() => Number) @IsNumber() @Min(30) @Max(250) weightKg!: number;
  @Type(() => Number) @IsInt() @Min(120) @Max(230) heightCm!: number;
  @Type(() => Number) @IsInt() @Min(14) @Max(100) age!: number;
  @IsIn(['male', 'female']) sex!: 'male' | 'female';
  @IsIn(['sedentary', 'light', 'moderate', 'high']) activity!: 'sedentary' | 'light' | 'moderate' | 'high';
  @IsIn(['bulk', 'maintain', 'cut']) goal!: 'bulk' | 'maintain' | 'cut';
}

export class ProgramExerciseDto {
  @IsString() @IsNotEmpty() exerciseId!: string;
  @IsInt() @Min(1) @Max(10) sets!: number;
  @IsString() @IsNotEmpty() @MaxLength(20) reps!: string;
  @IsInt() @Min(0) @Max(600) restSeconds!: number;
  @IsOptional() @IsInt() @Min(0) @Max(5) rir?: number;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
  @IsOptional() @IsBoolean() supersetNext?: boolean;
}

export class WorkoutDto {
  @IsString() @IsNotEmpty() @MaxLength(40) id!: string;
  @IsString() @IsNotEmpty() @MaxLength(60) name!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => ProgramExerciseDto)
  exercises!: ProgramExerciseDto[];
}

export class CustomProgramDto {
  @IsString() @IsNotEmpty() @MaxLength(60) name!: string;
  @IsOptional() @IsString() @MaxLength(500) description: string = '';
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(7) @ValidateNested({ each: true }) @Type(() => WorkoutDto)
  workouts!: WorkoutDto[];
  @IsOptional() @IsInt() @Min(1) @Max(104) durationWeeks?: number | null;
  @IsOptional() @IsDateString() startedOn?: string | null;
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Mensurations en cm ; seules les clés connues sont gardées (cleanMeasurements). */
export class SaveMeasurementsDto {
  @IsDateString() date!: string;
  @IsObject() values!: Record<string, number>;
}

export class AddPhotoDto {
  @IsDateString() date!: string;
  @IsIn(PHOTO_POSES) pose!: PhotoPose;
}

export class BodyCompareQueryDto {
  @IsOptional() @Matches(MONTH) from?: string;
  @IsOptional() @Matches(MONTH) to?: string;
}
