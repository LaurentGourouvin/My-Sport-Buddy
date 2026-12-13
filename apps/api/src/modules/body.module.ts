import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BodyService } from '../application/body.service';
import { BODY_MEASUREMENT_REPOSITORY, PHOTO_STORAGE, PROGRESS_PHOTO_REPOSITORY } from '../domain/body';
import { WEIGHT_REPOSITORY } from '../domain/progress';
import { BodyMeasurementEntity, ProgressPhotoEntity } from '../infrastructure/persistence/body.entities';
import { TypeOrmBodyMeasurementRepository, TypeOrmProgressPhotoRepository } from '../infrastructure/persistence/body.repositories';
import { WeightEntryEntity } from '../infrastructure/persistence/entities';
import { TypeOrmWeightRepository } from '../infrastructure/persistence/repositories';
import { DiskPhotoStorage } from '../infrastructure/storage/disk-photo.storage';
import { BodyController } from '../presentation/body.controller';

/** Suivi du corps : mensurations, photos de progression (fichiers privés sur le serveur) et comparaison mensuelle. */
@Module({
  imports: [TypeOrmModule.forFeature([BodyMeasurementEntity, ProgressPhotoEntity, WeightEntryEntity])],
  controllers: [BodyController],
  providers: [
    BodyService,
    { provide: BODY_MEASUREMENT_REPOSITORY, useClass: TypeOrmBodyMeasurementRepository },
    { provide: PROGRESS_PHOTO_REPOSITORY, useClass: TypeOrmProgressPhotoRepository },
    { provide: PHOTO_STORAGE, useClass: DiskPhotoStorage },
    { provide: WEIGHT_REPOSITORY, useClass: TypeOrmWeightRepository },
  ],
})
export class BodyModule {}
