import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ENCOURAGEMENTS } from '../data/encouragements.data';
import { EncouragementEntity } from './entities';

/** Charge les messages d'encouragement en base au démarrage (upsert sur l'id : idempotent). */
@Injectable()
export class EncouragementSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(EncouragementSeeder.name);

  constructor(@InjectRepository(EncouragementEntity) private readonly repo: Repository<EncouragementEntity>) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.repo.upsert(ENCOURAGEMENTS, { conflictPaths: ['id'], skipUpdateIfNoValuesChanged: true });
    this.logger.log(`${ENCOURAGEMENTS.length} messages d'encouragement à jour`);
  }
}
