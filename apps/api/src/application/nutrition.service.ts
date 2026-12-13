import { Injectable } from '@nestjs/common';
import { computeTargets, NutritionProfile } from '../domain/nutrition';
import { NUTRITION_ADVICE, NUTRITION_DISCLAIMER, SAMPLE_DAY } from '../infrastructure/data/nutrition-advice.data';

@Injectable()
export class NutritionService {
  targets(profile: NutritionProfile) {
    return computeTargets(profile);
  }

  advice() {
    return { disclaimer: NUTRITION_DISCLAIMER, sections: NUTRITION_ADVICE, sampleDay: SAMPLE_DAY };
  }
}
