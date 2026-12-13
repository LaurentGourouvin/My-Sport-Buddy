import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { NutritionService } from '../application/nutrition.service';
import { Locale } from '../domain/locale';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { NutritionQueryDto } from './dto';
import { Lang } from './locale.decorator';

@Controller('nutrition')
@UseGuards(JwtAuthGuard)
export class NutritionController {
  constructor(private readonly nutrition: NutritionService) {}

  @Get('targets')
  targets(@Query() q: NutritionQueryDto) {
    return this.nutrition.targets(q);
  }

  @Get('advice')
  advice(@Lang() locale: Locale) {
    return this.nutrition.advice(locale);
  }
}
