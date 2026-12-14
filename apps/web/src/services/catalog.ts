import { Cable, Dumbbell, PersonStanding } from '@lucide/vue';
import type { Component } from 'vue';
import type { Gear } from './types';

/** Valeurs d'énumération telles qu'elles existent dans les données ; les libellés sont dans enum.* des traductions. */
export const DISCIPLINES = ['musculation', 'crossfit', 'course', 'vélo', 'cardio', 'étirement'] as const;
export const GOALS = ['prise de muscle', 'force', 'perte de poids', 'remise en forme', 'crossfit', 'course', 'vélo', 'souplesse', 'abdos'] as const;

/** Disciplines d'endurance : effort mesuré en durée, sans charge ni repos. */
const ENDURANCE: ReadonlySet<string> = new Set(['course', 'vélo', 'cardio']);
export const isEnduranceDiscipline = (discipline: string | undefined) => ENDURANCE.has(discipline ?? '');
/** Étirements et mobilité : positions tenues quelques secondes, sans charge. */
export const isStretchDiscipline = (discipline: string | undefined) => discipline === 'étirement';

/** Types de matériel, dans l'ordre des filtres ; libellés dans enum.gear.* des traductions. */
export const GEARS: readonly Gear[] = ['none', 'band', 'equipment'];
export const GEAR_ICONS: Record<Gear, Component> = { none: PersonStanding, band: Cable, equipment: Dumbbell };
