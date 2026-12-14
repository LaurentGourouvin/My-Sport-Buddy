import { Exercise, Muscle } from './exercise';

/**
 * Exercices de remplacement : mêmes muscles principaux, avec un autre matériel
 * (sans matériel, élastique, salle). Règle pure, sans dépendance.
 */

type Comparable = Pick<Exercise, 'id' | 'primaryMuscles' | 'secondaryMuscles' | 'gear'> & Partial<Pick<Exercise, 'discipline'>>;

/** Nombre d'alternatives gardées par type de matériel. */
export const ALTERNATIVES_PER_GEAR = 4;

/** Famille d'effort : on ne remplace un exercice que par un exercice de la même famille. */
const family = (e: Comparable) => {
  if (e.primaryMuscles.includes(Muscle.Cardio)) return 'cardio';
  return e.discipline === 'étirement' ? 'stretch' : 'strength';
};
const shared = (a: Muscle[], b: Muscle[]) => a.filter((m) => b.includes(m)).length;

/** Score minimal pour être proposé : en dessous, l'exercice travaille surtout autre chose. */
export const MIN_SIMILARITY = 3;

/**
 * Proximité de `candidate` pour remplacer `target` (0 = pas un équivalent) :
 * il faut au moins un muscle principal en commun, et le cardio (comme un étirement) se remplace par un exercice de même famille.
 * Les muscles principaux comptent triple, et le muscle cible (le premier listé) donne un bonus ;
 * un muscle principal que `target` ne travaille pas du tout coûte un point.
 */
export function similarity(target: Comparable, candidate: Comparable): number {
  if (target.id === candidate.id || family(target) !== family(candidate)) return 0;
  const primary = shared(target.primaryMuscles, candidate.primaryMuscles);
  if (!primary) return 0;
  const worked = [...target.primaryMuscles, ...target.secondaryMuscles];
  const foreign = candidate.primaryMuscles.filter((m) => !worked.includes(m)).length;
  const sameFocus = candidate.primaryMuscles.includes(target.primaryMuscles[0]) ? 2 : 0;
  const score = 3 * primary + sameFocus
    + shared(target.primaryMuscles, candidate.secondaryMuscles)
    + shared(target.secondaryMuscles, candidate.primaryMuscles)
    - foreign;
  return Math.max(score, 0);
}

/** Ids des alternatives de `target`, les plus proches d'abord, au plus `perGear` par type de matériel. */
export function alternativesFor(target: Comparable, catalog: Comparable[], perGear = ALTERNATIVES_PER_GEAR): string[] {
  const ranked = catalog
    .map((candidate, order) => ({ candidate, order, score: similarity(target, candidate) }))
    .filter((c) => c.score >= MIN_SIMILARITY)
    .sort((a, b) => b.score - a.score || a.order - b.order);
  const taken = new Map<string, number>();
  const out: string[] = [];
  for (const { candidate } of ranked) {
    const n = taken.get(candidate.gear) ?? 0;
    if (n >= perGear) continue;
    taken.set(candidate.gear, n + 1);
    out.push(candidate.id);
  }
  return out;
}

/** Ajoute à chaque exercice ses alternatives prises dans le même catalogue. */
export function withAlternatives<T extends Comparable>(catalog: T[]): (T & { alternatives: string[] })[] {
  return catalog.map((e) => ({ ...e, alternatives: alternativesFor(e, catalog) }));
}
