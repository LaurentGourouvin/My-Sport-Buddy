import type { UserProfile } from './types';

/**
 * Date de la dernière mise à jour du contenu de la visite guidée.
 * Une visite terminée avant cette date est reproposée une fois, pour montrer les nouveautés.
 * À avancer quand on ajoute ou modifie des étapes.
 */
export const TOUR_UPDATED_AT = '2026-12-13T18:30:00Z';

/** La visite se lance après l'assistant de bienvenue, tant qu'elle n'a pas été vue dans sa version actuelle. */
export function needsTour(profile: Pick<UserProfile, 'onboardedAt' | 'tourDoneAt'> | null | undefined): boolean {
  if (!profile?.onboardedAt) return false;
  return !profile.tourDoneAt || Date.parse(profile.tourDoneAt) < Date.parse(TOUR_UPDATED_AT);
}
