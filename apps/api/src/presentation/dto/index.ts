import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested,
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
}

export class NutritionQueryDto {
  @Type(() => Number) @IsNumber() @Min(30) @Max(250) weightKg!: number;
  @Type(() => Number) @IsInt() @Min(120) @Max(230) heightCm!: number;
  @Type(() => Number) @IsInt() @Min(14) @Max(100) age!: number;
  @IsIn(['male', 'female']) sex!: 'male' | 'female';
  @IsIn(['sedentary', 'light', 'moderate', 'high']) activity!: 'sedentary' | 'light' | 'moderate' | 'high';
  @IsIn(['bulk', 'maintain', 'cut']) goal!: 'bulk' | 'maintain' | 'cut';
}
