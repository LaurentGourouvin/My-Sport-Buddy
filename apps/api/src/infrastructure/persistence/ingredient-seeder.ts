import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { normalizeSearch } from '../../domain/recipe';
import { CIQUAL_FOODS, CIQUAL_GROUPS_EN, ciqualGroupLabel } from '../data/ciqual.data';
import { IngredientEntity } from './nutrition.entities';

/**
 * Charge la table Ciqual dans la table `ingredient` au démarrage.
 * Upsert sur le code Ciqual : idempotent, et une nouvelle version du fichier met les valeurs à jour.
 */
@Injectable()
export class IngredientSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(IngredientSeeder.name);

  constructor(@InjectRepository(IngredientEntity) private readonly repo: Repository<IngredientEntity>) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows = CIQUAL_FOODS.map((f) => ({
      ciqualCode: f.code,
      userEmail: null,
      name: f.name,
      // Recherche dans les deux langues : « poulet » et « chicken » trouvent le même aliment.
      searchName: normalizeSearch(`${f.name} ${f.nameEn ?? ''}`),
      category: ciqualGroupLabel(f.group),
      nameEn: f.nameEn,
      categoryEn: f.nameEn ? ciqualGroupLabel(f.group, CIQUAL_GROUPS_EN) : null,
      kcal: f.kcal,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      fiber: f.fiber,
    }));
    // Une seule requête : ~3 300 lignes × 12 colonnes reste sous la limite de 65 535 paramètres de Postgres.
    await this.repo.upsert(rows, { conflictPaths: ['ciqualCode'], skipUpdateIfNoValuesChanged: true });
    this.logger.log(`${rows.length} ingrédients Ciqual à jour`);
  }
}
