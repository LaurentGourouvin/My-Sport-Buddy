import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReminderService } from '../application/reminder.service';
import { WORKOUT_LOG_REPOSITORY } from '../domain/progress';
import { PUSH_SENDER, PUSH_SUBSCRIPTION_REPOSITORY, REMINDER_PROFILE_REPOSITORY } from '../domain/reminder';
import { PushSubscriptionEntity, UserProfileEntity, WorkoutLogEntity } from '../infrastructure/persistence/entities';
import { TypeOrmPushSubscriptionRepository, TypeOrmReminderProfileRepository } from '../infrastructure/persistence/reminder.repositories';
import { TypeOrmWorkoutLogRepository } from '../infrastructure/persistence/repositories';
import { ReminderScheduler } from '../infrastructure/push/reminder.scheduler';
import { WebPushSender } from '../infrastructure/push/web-push.sender';
import { ReminderController } from '../presentation/reminder.controller';

/** Rappels d'entraînement par notification (Web Push), envoyés les jours prévus à l'heure choisie. */
@Module({
  imports: [TypeOrmModule.forFeature([PushSubscriptionEntity, UserProfileEntity, WorkoutLogEntity])],
  controllers: [ReminderController],
  providers: [
    ReminderService,
    ReminderScheduler,
    { provide: PUSH_SENDER, useClass: WebPushSender },
    { provide: PUSH_SUBSCRIPTION_REPOSITORY, useClass: TypeOrmPushSubscriptionRepository },
    { provide: REMINDER_PROFILE_REPOSITORY, useClass: TypeOrmReminderProfileRepository },
    { provide: WORKOUT_LOG_REPOSITORY, useClass: TypeOrmWorkoutLogRepository },
  ],
})
export class ReminderModule {}
