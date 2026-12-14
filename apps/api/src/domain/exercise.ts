export enum Muscle {
  Chest = 'pectoraux',
  UpperBack = 'haut du dos',
  Lats = 'grand dorsal',
  FrontDelts = 'deltoïdes antérieurs',
  SideDelts = 'deltoïdes latéraux',
  RearDelts = 'deltoïdes postérieurs',
  Biceps = 'biceps',
  Triceps = 'triceps',
  Forearms = 'avant-bras',
  Quads = 'quadriceps',
  Hamstrings = 'ischio-jambiers',
  Glutes = 'fessiers',
  Calves = 'mollets',
  Abs = 'abdominaux',
  Obliques = 'obliques',
  LowerBack = 'lombaires',
  Adductors = 'adducteurs',
  Cardio = 'système cardio-vasculaire',
}

export type ExerciseCategory = 'machine' | 'poulie' | 'poids libre' | 'poids du corps' | 'élastique' | 'cardio';

/** Matériel nécessaire, pour proposer des alternatives : rien, un élastique, ou du matériel (salle, barre, corde…). */
export type Gear = 'none' | 'band' | 'equipment';
export const GEARS: Gear[] = ['none', 'band', 'equipment'];

/** Pratique sportive : sert à filtrer le catalogue et à construire les programmes. */
export type Discipline = 'musculation' | 'crossfit' | 'course' | 'vélo' | 'cardio' | 'étirement';
export const DISCIPLINES: Discipline[] = ['musculation', 'crossfit', 'course', 'vélo', 'cardio', 'étirement'];

export interface ExerciseVideo {
  channel: string;
  title: string;
  /** Recherche YouTube ciblée sur la chaîne : toujours fiable. */
  searchUrl: string;
  /** Renseigner uniquement après vérification manuelle. Ne jamais inventer. */
  youtubeId?: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  discipline: Discipline;
  equipment: string;
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  instructions: string[];
  commonMistakes: string[];
  video: ExerciseVideo;
  gear: Gear;
  /** Exercices équivalents (mêmes muscles), les plus proches d'abord : voir alternativesFor. */
  alternatives: string[];
}

/** Exercice tel qu'écrit dans les données : le matériel et les alternatives sont déduits ensuite. */
export type ExerciseSource = Omit<Exercise, 'gear' | 'alternatives'>;

export function youtubeSearchUrl(channel: string, query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${channel} ${query}`)}`;
}
