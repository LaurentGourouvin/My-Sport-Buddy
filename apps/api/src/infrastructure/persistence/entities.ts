import { Column, CreateDateColumn, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_profile')
export class UserProfileEntity {
  @PrimaryColumn() email!: string;
  @Column({ type: 'int', nullable: true }) heightCm!: number | null;
  @Column({ type: 'int', nullable: true }) birthYear!: number | null;
  @Column({ type: 'varchar', default: 'male' }) sex!: 'male' | 'female';
  @Column({ type: 'date' }) programStartDate!: string;
  @Column({ type: 'real', default: 80 }) targetWeightKg!: number;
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

export const ENTITIES = [UserProfileEntity, WeightEntryEntity, WorkoutLogEntity];
