import { i18n } from '../i18n';

/** Les valeurs venant des données (« prise de muscle », « vélo »…) deviennent des clés : sans accents ni espaces. */
export const slug = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_');

export type EnumKind = 'discipline' | 'goal' | 'goalAction' | 'location' | 'level' | 'category' | 'gear' | 'muscle' | 'nextTime';

/** Libellé traduit d'une valeur d'énumération ; repli sur la valeur brute si la traduction manque. */
export function enumLabel(kind: EnumKind, value: string): string {
  const key = `enum.${kind}.${slug(value)}`;
  return i18n.global.te(key) || i18n.global.te(key, 'fr') ? i18n.global.t(key) : value;
}

export const muscleList = (muscles: string[]) => muscles.map((m) => enumLabel('muscle', m)).join(', ');
