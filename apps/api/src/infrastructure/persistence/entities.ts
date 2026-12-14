import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Workout } from '../../domain/program';
import { NextTime, SetLog } from '../../domain/progress';

@Entity('user_profile')
export class UserProfileEntity {
  @PrimaryColumn() email!: string;
  @Column({ type: 'int', nullable: true }) heightCm!: number | null;
  @Column({ type: 'int', nullable: true }) birthYear!: number | null;
  @Column({ type: 'varchar', default: 'male' }) sex!: 'male' | 'female';
  @Column({ type: 'date' }) programStartDate!: string;
  /** Départ propre à un plan intégré (phase changée avant la date) : plan → YYYY-MM-DD. */
  @Column({ type: 'jsonb', default: () => "'{}'" }) planStartDates!: Record<string, string>;
  @Column({ type: 'real', default: 80 }) targetWeightKg!: number;
  /** Ancien programme actif (avant le suivi en parallèle) : lu une seule fois pour remplir programIds. */
  @Column({ type: 'uuid', nullable: true }) activeCustomProgramId!: string | null;
  /** Programmes suivis ; null = profil enregistré avant le suivi en parallèle. */
  @Column({ type: 'jsonb', nullable: true }) programIds!: string[] | null;
  /** Jours d'entraînement : 0 = lundi … 6 = dimanche. */
  @Column({ type: 'jsonb', default: () => "'[0,2,4]'" }) trainingDays!: number[];
  /** Listes d'entrées ; les anciens profils ont une seule entrée en texte (relue par sanitizeWeekPlan / sanitizeDayPlan). */
  @Column({ type: 'jsonb', default: () => "'{}'" }) weekPlan!: Record<string, string[]>;
  @Column({ type: 'jsonb', default: () => "'{}'" }) dayPlan!: Record<string, string[]>;
  @Column({ type: 'varchar', length: 40, nullable: true }) firstName!: string | null;
  @Column({ type: 'varchar', default: 'moderate' }) activityLevel!: 'sedentary' | 'light' | 'moderate' | 'high';
  @Column({ type: 'varchar', default: 'bulk' }) nutritionGoal!: 'bulk' | 'maintain' | 'cut';
  @Column({ type: 'timestamptz', nullable: true }) onboardedAt!: string | null;
  @Column({ type: 'timestamptz', nullable: true }) tourDoneAt!: string | null;
  @Column({ type: 'varchar', length: 5, nullable: true }) reminderTime!: string | null;
  @Column({ type: 'varchar', length: 64, default: 'Europe/Paris' }) timeZone!: string;
  @Column({ type: 'date', nullable: true }) lastReminderOn!: string | null;
  @Column({ type: 'jsonb', default: () => "'{}'" }) loadIncrements!: Record<string, number>;
  /** Charges notées à l'avance : séance → exercice → kg par série. */
  @Column({ type: 'jsonb', default: () => "'{}'" }) plannedLoads!: Record<string, Record<string, (number | null)[]>>;
  /** Reps notées à l'avance, même forme. */
  @Column({ type: 'jsonb', default: () => "'{}'" }) plannedReps!: Record<string, Record<string, (number | null)[]>>;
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
  @Column({ type: 'varchar', nullable: true }) workoutName!: string | null;
  @Column({ type: 'jsonb' }) sets!: SetLog[];
  @Column({ type: 'timestamptz', nullable: true }) startedAt!: string | null;
  @Column({ type: 'int', nullable: true }) durationSeconds!: number | null;
  @Column({ type: 'smallint', nullable: true }) rating!: number | null;
  @Column({ type: 'varchar', nullable: true }) nextTime!: NextTime | null;
  @Column({ type: 'text', nullable: true }) comment!: string | null;
  @Column({ type: 'int', nullable: true }) encouragementId!: number | null;
  @CreateDateColumn() createdAt!: Date;
}

@Entity('custom_program')
export class CustomProgramEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userEmail!: string;
  @Column() name!: string;
  @Column({ type: 'text', default: '' }) description!: string;
  @Column({ type: 'jsonb' }) workouts!: Workout[];
  @Column({ type: 'int', nullable: true }) durationWeeks!: number | null;
  @Column({ type: 'date', nullable: true }) startedOn!: string | null;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

/** Messages d'encouragement affichés en fin de séance (chargés depuis encouragements.data.ts au démarrage). */
@Entity('encouragement')
export class EncouragementEntity {
  @PrimaryColumn({ type: 'int' }) id!: number;
  @Column() category!: string;
  @Column({ type: 'text' }) text!: string;
  @Column({ type: 'text', nullable: true }) textEn!: string | null;
  @Column({ type: 'text', nullable: true }) textIt!: string | null;
}

/** Appareil abonné aux notifications (Web Push). Un utilisateur peut en avoir plusieurs. */
@Entity('push_subscription')
export class PushSubscriptionEntity {
  @PrimaryColumn({ type: 'text' }) endpoint!: string;
  @Index() @Column() userEmail!: string;
  @Column({ type: 'text' }) p256dh!: string;
  @Column({ type: 'text' }) auth!: string;
  @Column({ type: 'varchar', length: 2, default: 'fr' }) locale!: 'fr' | 'en' | 'it';
  @CreateDateColumn() createdAt!: Date;
}

export const ENTITIES = [UserProfileEntity, WeightEntryEntity, WorkoutLogEntity, CustomProgramEntity, EncouragementEntity, PushSubscriptionEntity];
