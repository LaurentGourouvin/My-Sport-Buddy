import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WeightEntry, WeightRepository, WorkoutLog, WorkoutLogRepository } from '../../domain/progress';
import { UserProfile, UserProfileRepository } from '../../domain/user';
import { UserProfileEntity, WeightEntryEntity, WorkoutLogEntity } from './entities';

@Injectable()
export class TypeOrmWeightRepository implements WeightRepository {
  constructor(@InjectRepository(WeightEntryEntity) private readonly repo: Repository<WeightEntryEntity>) {}
  findByUser(userEmail: string): Promise<WeightEntry[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'ASC' } });
  }
  save(entry: WeightEntry): Promise<WeightEntry> {
    return this.repo.save(this.repo.create(entry));
  }
}

@Injectable()
export class TypeOrmWorkoutLogRepository implements WorkoutLogRepository {
  constructor(@InjectRepository(WorkoutLogEntity) private readonly repo: Repository<WorkoutLogEntity>) {}
  findByUser(userEmail: string): Promise<WorkoutLog[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'DESC' } });
  }
  save(log: WorkoutLog): Promise<WorkoutLog> {
    return this.repo.save(this.repo.create(log));
  }
}

@Injectable()
export class TypeOrmUserProfileRepository implements UserProfileRepository {
  constructor(@InjectRepository(UserProfileEntity) private readonly repo: Repository<UserProfileEntity>) {}
  findByEmail(email: string): Promise<UserProfile | null> {
    return this.repo.findOne({ where: { email } });
  }
  save(profile: UserProfile): Promise<UserProfile> {
    return this.repo.save(this.repo.create(profile));
  }
}
