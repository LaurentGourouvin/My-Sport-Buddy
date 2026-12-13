import { Locale, TranslatedLocale } from './locale';

export interface Encouragement {
  id: number;
  category: string;
  /** Texte source, en français. */
  text: string;
  translations: Partial<Record<TranslatedLocale, string>>;
}

/** Texte du message dans la langue demandée, le français s'il n'est pas traduit. */
export const messageText = (message: Encouragement, locale: Locale): string =>
  (locale === 'fr' ? undefined : message.translations[locale]) ?? message.text;

export interface EncouragementRepository {
  catalog(): Promise<Pick<Encouragement, 'id' | 'category'>[]>;
  findOne(id: number): Promise<Encouragement | null>;
}
export const ENCOURAGEMENT_REPOSITORY = Symbol('ENCOURAGEMENT_REPOSITORY');

/** Accorde les marques {masculin|féminin} selon le profil. */
export function genderize(text: string, sex: 'male' | 'female'): string {
  return text.replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m: string, f: string) => (sex === 'female' ? f : m));
}

/** Ce qui rend un message personnel : accords, objectif de poids et prénom. */
export interface MessageContext {
  locale: Locale;
  sex: 'male' | 'female';
  targetWeightKg: number;
  firstName: string;
}

/**
 * Prépare un message pour l'utilisateur : accords {m|f}, puis variables {objectif} (poids visé) et {prenom}.
 * Sans prénom connu, « Bravo {prenom}, … » devient « Bravo, … ».
 */
export function personalize(text: string, ctx: MessageContext): string {
  const target = ctx.targetWeightKg.toLocaleString(ctx.locale, { maximumFractionDigits: 1 });
  const name = ctx.firstName.trim();
  return genderize(text, ctx.sex)
    .replaceAll('{objectif}', target)
    .replaceAll(' {prenom}', name ? ` ${name}` : '')
    .replaceAll('{prenom}', name);
}

/** Hash simple et stable d'une chaîne (pour les séances enregistrées avant les messages). */
export function stableHash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + (value.codePointAt(i) ?? 0)) >>> 0;
  return h;
}

/**
 * Tire un message en évitant ceux déjà vus récemment.
 * `random` est injecté pour les tests.
 */
export function pickEncouragementId(ids: number[], recent: number[], random: () => number = Math.random): number | null {
  if (!ids.length) return null;
  const recentSet = new Set(recent);
  const pool = ids.filter((id) => !recentSet.has(id));
  const from = pool.length ? pool : ids;
  return from[Math.floor(random() * from.length)];
}

/** Messages adaptés à la séance : pas de message « cardio » après une séance de fonte, et inversement. */
export function eligibleIds(catalog: Pick<Encouragement, 'id' | 'category'>[], volumeKg: number): number[] {
  const strength = volumeKg > 0;
  return catalog.filter((m) => (strength ? m.category !== 'endurance' : m.category !== 'progression')).map((m) => m.id);
}
