import { Injectable } from '@nestjs/common';
import { Locale } from '../domain/locale';
import { computeTargets, NutritionProfile } from '../domain/nutrition';
import { contentFor } from '../infrastructure/data/content';

@Injectable()
export class NutritionService {
  targets(profile: NutritionProfile) {
    return computeTargets(profile);
  }

  advice(locale: Locale) {
    return contentFor(locale).advice;
  }
}
