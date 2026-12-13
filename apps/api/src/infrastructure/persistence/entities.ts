import { Column, CreateDateColumn, Entity, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Workout } from '../../domain/program';

@Entity('user_profile')
export class UserProfileEntity {
  @PrimaryColumn() email!: string;
  @Column({ type: 'int', nullable: true }) heightCm!: number | null;
  @Column({ type: 'int', nullable: true }) birthYear!: number | null;
  @Column({ type: 'varchar', default: 'male' }) sex!: 'male' | 'female';
  @Column({ type: 'date' }) programStartDate!: string;
  @Column({ type: 'real', default: 80 }) targetWeightKg!: number;
  @Column({ type: 'uuid', nullable: true }) activeCustomProgramId!: string | null;
}

@Entity('weight_entry')
export class WeightEntryEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userEmail!: string;
  @Column({ type: 'date' }) date!: string;
  @Column({ type: 'real' }) weightKg!: number;
  @CreateDateColumn() createdAt!: Date;
}

@Entity('workout_log')
export class WorkoutLogEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userEmail!: string;
  @Column({ type: 'date' }) date!: string;
  @Column() workoutId!: string;
  @Column({ type: 'jsonb' }) sets!: { exerciseId: string; setIndex: number; reps: number; weightKg: number }[];
  @CreateDateColumn() createdAt!: Date;
}

@Entity('custom_program')
export class CustomProgramEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userEmail!: string;
  @Column() name!: string;
  @Column({ type: 'text', default: '' }) description!: string;
  @Column({ type: 'jsonb' }) workouts!: Workout[];
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

export const ENTITIES = [UserProfileEntity, WeightEntryEntity, WorkoutLogEntity, CustomProgramEntity];
