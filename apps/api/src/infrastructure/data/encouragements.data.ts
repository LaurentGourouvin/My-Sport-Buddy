import groups from './encouragements.json';

/**
 * Messages d'encouragement originaux, écrits pour l'appli (aucune citation reprise d'un tiers), dans encouragements.json.
 * Syntaxe {masculin|féminin} : accordée selon le profil.
 * Les ids suivent l'ordre du fichier et sont gardés dans les séances : ajouter seulement à la fin du dernier groupe.
 */
export type EncouragementCategory = 'effort' | 'constance' | 'progression' | 'mental' | 'récupération' | 'fun' | 'objectif' | 'endurance';
export interface EncouragementSeed { id: number; category: EncouragementCategory; text: string }

let next = 1;
export const ENCOURAGEMENTS: EncouragementSeed[] = (groups as { category: EncouragementCategory; messages: string[] }[]).flatMap(
  ({ category, messages }) => messages.map((text) => ({ id: next++, category, text })),
);
