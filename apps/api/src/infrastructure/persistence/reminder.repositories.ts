import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { PushSubscriptionRecord, PushSubscriptionRepository, ReminderProfileRepository } from '../../domain/reminder';
import { UserProfile } from '../../domain/user';
import { PushSubscriptionEntity, UserProfileEntity } from './entities';
import { toProfile } from './profile.mapper';

@Injectable()
export class TypeOrmPushSubscriptionRepository implements PushSubscriptionRepository {
  constructor(@InjectRepository(PushSubscriptionEntity) private readonly repo: Repository<PushSubscriptionEntity>) {}
  findByUser(userEmail: string): Promise<PushSubscriptionRecord[]> {
    return this.repo.find({ where: { userEmail } });
  }
  async save(subscription: PushSubscriptionRecord): Promise<void> {
    // Même appareil (endpoint) : on remplace, éventuellement pour un autre compte.
    await this.repo.save(this.repo.create(subscription));
  }
  async delete(endpoint: string): Promise<void> {
    await this.repo.delete({ endpoint });
  }
}

@Injectable()
export class TypeOrmReminderProfileRepository implements ReminderProfileRepository {
  constructor(@InjectRepository(UserProfileEntity) private readonly repo: Repository<UserProfileEntity>) {}
  async findWithReminders(): Promise<UserProfile[]> {
    const entities = await this.repo.find({ where: { reminderTime: Not(IsNull()) } });
    return entities.map((e) => toProfile(e));
  }
  async markReminded(email: string, date: string): Promise<void> {
    await this.repo.update({ email }, { lastReminderOn: date });
  }
}
