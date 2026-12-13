import { Car, FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling, Motorbike, PawPrint, PersonStanding, Piano, WashingMachine } from '@lucide/vue';
import type { Component } from 'vue';
import type { NextTime } from './types';

/** Ressenti de 1 à 5 : l'icône ; le libellé est dans rating.<n> des traductions. */
export const RATING_ICONS: Record<number, Component> = {
  1: FaceAngry, 2: FaceSlightlyFrowning, 3: FaceNeutral, 4: FaceSlightlySmiling, 5: FaceGrinning,
};
export const RATINGS = [1, 2, 3, 4, 5] as const;

export const NEXT_TIMES: NextTime[] = ['augmenter la charge', 'plus de reps', 'garder pareil', 'alléger'];

/** Icône de chaque objet de référence pour les équivalences de tonnage (ids du domaine API). */
export const EQUIVALENCE_ICONS: Record<string, Component> = {
  elephant: PawPrint, car: Car, piano: Piano, motorbike: Motorbike, sumo: PersonStanding, 'washing-machine': WashingMachine,
};
