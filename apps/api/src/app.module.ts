import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadConfig } from './infrastructure/config';
import { BODY_ENTITIES } from './infrastructure/persistence/body.entities';
import { ENTITIES } from './infrastructure/persistence/entities';
import { NUTRITION_ENTITIES } from './infrastructure/persistence/nutrition.entities';
import { AuthModule } from './modules/auth.module';
import { BodyModule } from './modules/body.module';
import { NutritionModule } from './modules/nutrition.module';
import { ReminderModule } from './modules/reminder.module';
import { SharedModule } from './modules/shared.module';
import { TrainingModule } from './modules/training.module';
import { HealthController } from './presentation/health.controller';

const { db } = loadConfig();

@Module({
  imports: [
    SharedModule,
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: db.host,
      port: db.port,
      username: db.user,
      password: db.password,
      database: db.name,
      entities: [...ENTITIES, ...NUTRITION_ENTITIES, ...BODY_ENTITIES],
      // Pratique pour démarrer. Passer DB_SYNC=false et utiliser des migrations quand le schéma se stabilise.
      synchronize: db.sync,
    }),
    AuthModule,
    TrainingModule,
    NutritionModule,
    ReminderModule,
    BodyModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
