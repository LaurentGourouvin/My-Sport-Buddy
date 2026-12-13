import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { MeasurementValues, PhotoPose } from '../../domain/body';

/** Mensurations d'un jour (en cm). Une seule ligne par utilisateur et par jour. */
@Entity('body_measurement')
@Index(['userEmail', 'date'], { unique: true })
export class BodyMeasurementEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userEmail!: string;
  @Column({ type: 'date' }) date!: string;
  @Column({ type: 'jsonb', default: () => "'{}'" }) values!: MeasurementValues;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

/** Photo de progression : métadonnées en base, fichier sur le disque du serveur (PHOTOS_DIR). */
@Entity('progress_photo')
export class ProgressPhotoEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column() userEmail!: string;
  @Column({ type: 'date' }) date!: string;
  @Column({ type: 'varchar', length: 10 }) pose!: PhotoPose;
  @Column({ type: 'varchar', length: 80 }) fileName!: string;
  @Column({ type: 'varchar', length: 20 }) contentType!: string;
  @Column({ type: 'int' }) sizeBytes!: number;
  @CreateDateColumn() createdAt!: Date;
}

export const BODY_ENTITIES = [BodyMeasurementEntity, ProgressPhotoEntity];
