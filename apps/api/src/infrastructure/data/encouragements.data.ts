import groups from './encouragements.json';
import en from './i18n/en/encouragements.json';
import it from './i18n/it/encouragements.json';

/**
 * Messages d'encouragement originaux, écrits pour l'appli (aucune citation reprise d'un tiers), dans encouragements.json,
 * traduits dans i18n/<langue>/encouragements.json (mêmes groupes, même ordre).
 * Syntaxe {masculin|féminin} : accordée selon le profil ; variables {objectif} et {prenom}.
 * Les ids suivent l'ordre du fichier et sont gardés dans les séances : ajouter seulement à la fin du dernier groupe,
 * et dans les trois fichiers.
 */
export type EncouragementCategory = 'effort' | 'constance' | 'progression' | 'mental' | 'récupération' | 'fun' | 'objectif' | 'endurance';
export interface EncouragementSeed { id: number; category: EncouragementCategory; text: string; textEn: string | null; textIt: string | null }

type Groups = { category: string; messages: string[] }[];
const flat = (list: Groups) => list.flatMap((g) => g.messages);
const [textsEn, textsIt] = [flat(en), flat(it)];

let next = 1;
export const ENCOURAGEMENTS: EncouragementSeed[] = (groups as { category: EncouragementCategory; messages: string[] }[]).flatMap(
  ({ category, messages }) =>
    messages.map((text) => {
      const id = next++;
      return { id, category, text, textEn: textsEn[id - 1] ?? null, textIt: textsIt[id - 1] ?? null };
    }),
);
