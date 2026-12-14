import { migratedProgramIds, sanitizeDayPlan, sanitizeWeekPlan } from '../../domain/schedule';
import { UserProfile } from '../../domain/user';
import { UserProfileEntity } from './entities';

/**
 * Profil lu en base, migré en douceur :
 * sans programIds, il suit son ancien programme actif (ou le plan 12 mois) ;
 * l'ancien planning (une séance par jour, en texte) est relu en listes.
 */
export function toProfile({ activeCustomProgramId, programIds, weekPlan, dayPlan, ...rest }: UserProfileEntity, today = new Date()): UserProfile {
  return {
    ...rest,
    programIds: programIds ?? migratedProgramIds(activeCustomProgramId),
    weekPlan: sanitizeWeekPlan(weekPlan ?? {}),
    dayPlan: sanitizeDayPlan(dayPlan ?? {}, today.toISOString().slice(0, 10)),
  };
}
