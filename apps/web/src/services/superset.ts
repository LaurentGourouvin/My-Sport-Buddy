import type { ProgramExercise } from './types';

/** Un superset compte 2 (doubleset) ou 3 exercices (triset) au plus. Même règle que l'API (`domain/superset.ts`). */
export const MAX_SUPERSET_SIZE = 3;

type Linkable = Pick<ProgramExercise, 'supersetNext'>;
type Playable = Pick<ProgramExercise, 'supersetNext' | 'sets' | 'restSeconds'>;

/** Découpe une séance en blocs de positions : un exercice marqué `supersetNext` est enchaîné avec le suivant. */
export function exerciseBlocks(exercises: Linkable[]): number[][] {
  const blocks: number[][] = [];
  exercises.forEach((exercise, i) => {
    const current = blocks.at(-1);
    const chained = i > 0 && exercises[i - 1].supersetNext && current && current.length < MAX_SUPERSET_SIZE;
    if (chained) current.push(i);
    else blocks.push([i]);
  });
  return blocks;
}

export interface SupersetSlot {
  /** Numéro du superset dans la séance (1, 2…), gardé dans les séries enregistrées. */
  superset: number;
  /** « A1 », « A2 », « B1 »… */
  label: string;
  size: number;
  first: boolean;
  last: boolean;
}

export const supersetLabel = (superset: number, position: number) => `${String.fromCodePoint(64 + superset)}${position}`;

/** Place de chaque exercice dans son superset (null s'il est seul). */
export function supersetSlots(exercises: Linkable[]): (SupersetSlot | null)[] {
  const slots: (SupersetSlot | null)[] = exercises.map(() => null);
  let superset = 0;
  for (const block of exerciseBlocks(exercises)) {
    if (block.length < 2) continue;
    superset++;
    block.forEach((i, position) => {
      slots[i] = { superset, label: supersetLabel(superset, position + 1), size: block.length, first: position === 0, last: position === block.length - 1 };
    });
  }
  return slots;
}

/** Ce qui vient après le repos : la série suivante, le tour suivant d'un superset, ou l'exercice (position) suivant. */
export type NextStep = { kind: 'set' | 'round'; index: number; of: number } | { kind: 'exercise'; index: number };

/**
 * Repos à lancer après la série `si` de l'exercice `ei`, ou null.
 * Dans un superset, on enchaîne sans repos : le repos (celui du dernier exercice du groupe) vient à la fin du tour.
 */
export function restAfter(exercises: Playable[], ei: number, si: number): { seconds: number; next: NextStep } | null {
  const block = exerciseBlocks(exercises).find((b) => b.includes(ei))!;
  const inRound = block.filter((i) => exercises[i].sets > si);
  if (inRound.at(-1) !== ei) return null;
  const seconds = exercises[block.at(-1)!].restSeconds;
  const rounds = Math.max(...block.map((i) => exercises[i].sets));
  const after = block.at(-1)! + 1;
  let next: NextStep | null = null;
  if (si < rounds - 1) next = { kind: block.length > 1 ? 'round' : 'set', index: si + 2, of: rounds };
  else if (after < exercises.length) next = { kind: 'exercise', index: after };
  return seconds > 0 && next ? { seconds, next } : null;
}

/** Temps de repos réellement pris sur la séance : une fois par tour dans un superset. */
export function restRounds(exercises: Playable[]): number[] {
  const rest = exercises.map((e) => e.sets * e.restSeconds);
  for (const block of exerciseBlocks(exercises).filter((b) => b.length > 1)) {
    const lastRest = exercises[block.at(-1)!].restSeconds;
    block.forEach((i) => (rest[i] = 0));
    rest[block.at(-1)!] = lastRest * Math.max(...block.map((i) => exercises[i].sets));
  }
  return rest;
}

/** Lie (ou délie) l'exercice `i` au suivant. */
export function toggleLink(exercises: ProgramExercise[], i: number) {
  if (exercises[i].supersetNext) delete exercises[i].supersetNext;
  else exercises[i].supersetNext = true;
}

/** Peut-on lier l'exercice `i` au suivant sans dépasser un triset ? */
export function canLink(exercises: Linkable[], i: number): boolean {
  if (i >= exercises.length - 1) return false;
  if (exercises[i].supersetNext) return true;
  const blocks = exerciseBlocks(exercises);
  const size = (pos: number) => blocks.find((b) => b.includes(pos))!.length;
  return size(i) + size(i + 1) <= MAX_SUPERSET_SIZE;
}

/** Sort l'exercice `i` de son superset (avant un déplacement ou une suppression). */
export function detach(exercises: ProgramExercise[], i: number) {
  delete exercises[i].supersetNext;
  if (i > 0) delete exercises[i - 1].supersetNext;
}
