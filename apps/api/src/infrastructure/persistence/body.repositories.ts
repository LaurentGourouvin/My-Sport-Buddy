import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BodyMeasurement, BodyMeasurementRepository, ProgressPhoto, ProgressPhotoRepository } from '../../domain/body';
import { BodyMeasurementEntity, ProgressPhotoEntity } from './body.entities';

@Injectable()
export class TypeOrmBodyMeasurementRepository implements BodyMeasurementRepository {
  constructor(@InjectRepository(BodyMeasurementEntity) private readonly repo: Repository<BodyMeasurementEntity>) {}
  findByUser(userEmail: string): Promise<BodyMeasurement[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'DESC' } });
  }
  findByDate(userEmail: string, date: string): Promise<BodyMeasurement | null> {
    return this.repo.findOne({ where: { userEmail, date } });
  }
  save(entry: BodyMeasurement): Promise<BodyMeasurement> {
    return this.repo.save(this.repo.create(entry));
  }
  async delete(userEmail: string, id: string): Promise<boolean> {
    return ((await this.repo.delete({ userEmail, id })).affected ?? 0) > 0;
  }
}

@Injectable()
export class TypeOrmProgressPhotoRepository implements ProgressPhotoRepository {
  constructor(@InjectRepository(ProgressPhotoEntity) private readonly repo: Repository<ProgressPhotoEntity>) {}
  findByUser(userEmail: string): Promise<ProgressPhoto[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'DESC', createdAt: 'DESC' } });
  }
  findOne(userEmail: string, id: string): Promise<ProgressPhoto | null> {
    return this.repo.findOne({ where: { userEmail, id } });
  }
  save(photo: ProgressPhoto): Promise<ProgressPhoto> {
    return this.repo.save(this.repo.create(photo));
  }
  async delete(userEmail: string, id: string): Promise<void> {
    await this.repo.delete({ userEmail, id });
  }
}
