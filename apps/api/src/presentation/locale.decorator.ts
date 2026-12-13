import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Locale, parseLocale } from '../domain/locale';

/** Langue demandée par le navigateur (en-tête Accept-Language), français par défaut. */
export const Lang = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Locale => parseLocale(ctx.switchToHttp().getRequest().headers['accept-language']),
);
