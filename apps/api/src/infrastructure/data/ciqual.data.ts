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
}

type Row = [number, string, string, number, number, number, number, number];

export const CIQUAL_SOURCE: string = ciqual.source;
export const CIQUAL_LICENCE: string = ciqual.licence;
export const CIQUAL_GROUPS: Record<string, string> = ciqual.groups;

export const CIQUAL_FOODS: CiqualFood[] = (ciqual.foods as Row[]).map(
  ([code, name, group, kcal, protein, carbs, fat, fiber]) => ({ code, name, group, kcal, protein, carbs, fat, fiber }),
);

/** Libellé lisible d'un groupe Ciqual (« viandes, oeufs, poissons » → « Viandes, oeufs, poissons »). */
export function ciqualGroupLabel(group: string): string {
  const label = CIQUAL_GROUPS[group] ?? 'Autres';
  return label.charAt(0).toUpperCase() + label.slice(1);
}
