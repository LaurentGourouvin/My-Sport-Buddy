import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WeightEntry, WeightRepository, WorkoutLog, WorkoutLogRepository } from '../../domain/progress';
import { UserProfile, UserProfileRepository } from '../../domain/user';
import { CustomProgram, CustomProgramRepository } from '../../domain/custom-program';
import { Encouragement, EncouragementRepository } from '../../domain/encouragement';
import { toProfile } from './profile.mapper';
import { CustomProgramEntity, EncouragementEntity, UserProfileEntity, WeightEntryEntity, WorkoutLogEntity } from './entities';

@Injectable()
export class TypeOrmWeightRepository implements WeightRepository {
  constructor(@InjectRepository(WeightEntryEntity) private readonly repo: Repository<WeightEntryEntity>) {}
  findByUser(userEmail: string): Promise<WeightEntry[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'ASC' } });
  }
  save(entry: WeightEntry): Promise<WeightEntry> {
    return this.repo.save(this.repo.create(entry));
  }
  async deleteByUser(userEmail: string): Promise<void> {
    await this.repo.delete({ userEmail });
  }
}

@Injectable()
export class TypeOrmWorkoutLogRepository implements WorkoutLogRepository {
  constructor(@InjectRepository(WorkoutLogEntity) private readonly repo: Repository<WorkoutLogEntity>) {}
  findByUser(userEmail: string): Promise<WorkoutLog[]> {
    return this.repo.find({ where: { userEmail }, order: { date: 'DESC', createdAt: 'DESC' } });
  }
  findOne(userEmail: string, id: string): Promise<WorkoutLog | null> {
    return this.repo.findOne({ where: { userEmail, id } });
  }
  save(log: WorkoutLog): Promise<WorkoutLog> {
    return this.repo.save(this.repo.create(log));
  }
  async deleteByUser(userEmail: string): Promise<void> {
    await this.repo.delete({ userEmail });
  }
}

@Injectable()
export class TypeOrmUserProfileRepository implements UserProfileRepository {
  constructor(@InjectRepository(UserProfileEntity) private readonly repo: Repository<UserProfileEntity>) {}
  async findByEmail(email: string): Promise<UserProfile | null> {
    const entity = await this.repo.findOne({ where: { email } });
    return entity && toProfile(entity);
  }
  async save(profile: UserProfile): Promise<UserProfile> {
    return toProfile(await this.repo.save(this.repo.create(profile)));
  }
}

@Injectable()
export class TypeOrmCustomProgramRepository implements CustomProgramRepository {
  constructor(@InjectRepository(CustomProgramEntity) private readonly repo: Repository<CustomProgramEntity>) {}
  findByUser(userEmail: string): Promise<CustomProgram[]> {
    return this.repo.find({ where: { userEmail }, order: { createdAt: 'ASC' } });
  }
  findOne(userEmail: string, id: string): Promise<CustomProgram | null> {
    return this.repo.findOne({ where: { userEmail, id } });
  }
  save(program: CustomProgram): Promise<CustomProgram> {
    return this.repo.save(this.repo.create(program));
  }
  async delete(userEmail: string, id: string): Promise<void> {
    await this.repo.delete({ userEmail, id });
  }
  async deleteByName(userEmail: string, name: string): Promise<void> {
    await this.repo.delete({ userEmail, name });
  }
}

@Injectable()
export class TypeOrmEncouragementRepository implements EncouragementRepository {
  private cached: Pick<Encouragement, 'id' | 'category'>[] | null = null;
  constructor(@InjectRepository(EncouragementEntity) private readonly repo: Repository<EncouragementEntity>) {}
  async catalog(): Promise<Pick<Encouragement, 'id' | 'category'>[]> {
    this.cached ??= await this.repo.find({ select: { id: true, category: true }, order: { id: 'ASC' } });
    return this.cached;
  }
  async findOne(id: number): Promise<Encouragement | null> {
    const e = await this.repo.findOne({ where: { id } });
    return e && { id: e.id, category: e.category, text: e.text, translations: { en: e.textEn ?? undefined, it: e.textIt ?? undefined } };
  }
}
