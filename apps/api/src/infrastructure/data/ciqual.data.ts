import ciqual from './ciqual.json';

/**
 * Base d'ingrédients : table Ciqual de l'Anses (valeurs pour 100 g), Licence Ouverte / Etalab 2.0.
 * Fichier généré par `apps/api/scripts/import-ciqual.mjs` : ne pas modifier à la main.
 */
export interface CiqualFood {
  code: number;
  name: string;
  group: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  nameEn: string | null;
}

type Row = [number, string, string, number, number, number, number, number, string | null];

export const CIQUAL_SOURCE: string = ciqual.source;
export const CIQUAL_LICENCE: string = ciqual.licence;
export const CIQUAL_GROUPS: Record<string, string> = ciqual.groups;
export const CIQUAL_GROUPS_EN: Record<string, string> = ciqual.groupsEn;

export const CIQUAL_FOODS: CiqualFood[] = (ciqual.foods as Row[]).map(
  ([code, name, group, kcal, protein, carbs, fat, fiber, nameEn]) => ({ code, name, group, kcal, protein, carbs, fat, fiber, nameEn }),
);

/** Libellé lisible d'un groupe Ciqual (« viandes, oeufs, poissons » → « Viandes, oeufs, poissons »). */
export function ciqualGroupLabel(group: string, groups: Record<string, string> = CIQUAL_GROUPS): string {
  const label = groups[group] ?? (groups === CIQUAL_GROUPS ? 'Autres' : 'Other');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
