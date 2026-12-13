import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsNotEmpty, IsUUID, MaxLength, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested,
} from 'class-validator';

export class AddWeightDto {
  @IsDateString() date!: string;
  @IsNumber() @Min(30) @Max(250) weightKg!: number;
}

export class SetLogDto {
  @IsString() exerciseId!: string;
  @IsInt() @Min(0) setIndex!: number;
  @IsInt() @Min(0) @Max(200) reps!: number;
  @IsNumber() @Min(0) @Max(1000) weightKg!: number;
}

export class LogWorkoutDto {
  @IsDateString() date!: string;
  @IsString() workoutId!: string;
  @IsArray() @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => SetLogDto) sets!: SetLogDto[];
}

export class UpdateProfileDto {
  @IsOptional() @IsInt() @Min(120) @Max(230) heightCm?: number;
  @IsOptional() @IsInt() @Min(1920) @Max(2015) birthYear?: number;
  @IsOptional() @IsIn(['male', 'female']) sex?: 'male' | 'female';
  @IsOptional() @IsDateString() programStartDate?: string;
  @IsOptional() @IsNumber() @Min(40) @Max(200) targetWeightKg?: number;
  @IsOptional() @IsUUID() activeCustomProgramId?: string | null;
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
}
