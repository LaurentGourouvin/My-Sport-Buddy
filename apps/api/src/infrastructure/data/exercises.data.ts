import { withAlternatives } from '../../domain/alternatives';
import { Exercise, ExerciseSource, Gear, Muscle as M } from '../../domain/exercise';
import { CROSSFIT_EXERCISES, ENDURANCE_EXERCISES, GCN, LL, SH, video } from './exercises-extra.data';
import { BAND_EXERCISES, BODYWEIGHT_EXERCISES } from './exercises-home.data';
import { CORE_EXERCISES, CORE_NO_GEAR_IDS } from './exercises-core.data';
import { STRETCH_EXERCISES } from './exercises-stretch.data';

/**
 * Catalogue d'exercices. Machines typiques d'un club Keepcool (plateau guidé + poulies + poids libres + cardio).
 * Vidéos : chaînes reconnues tournant de vraies vidéos (pas d'IA). youtubeId seulement s'il a été vérifié
 * sur la chaîne ; sinon la recherche ciblée sur la chaîne est utilisée à la place.
 */
const JN = 'Jeff Nippard';
const RP = 'Renaissance Periodization';

const GYM_EXERCISES: Omit<ExerciseSource, 'discipline'>[] = [
  // ---------- Pectoraux ----------
  {
    id: 'machine-chest-press',
    name: 'Développé couché à la machine (chest press)',
    category: 'machine',
    equipment: 'Machine chest press convergente',
    primaryMuscles: [M.Chest],
    secondaryMuscles: [M.FrontDelts, M.Triceps],
    instructions: [
      'Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine.',
      'Dos collé au dossier, omoplates serrées et basses.',
      'Pousse en expirant jusqu\'à bras presque tendus, sans verrouiller les coudes.',
      'Reviens lentement (2-3 s) jusqu\'à sentir l\'étirement des pectoraux.',
    ],
    commonMistakes: ['Siège trop haut (travail des épaules)', 'Décoller les épaules du dossier', 'Amplitude trop courte'],
    video: video('Life Fitness / Hammer Strength', 'Life Fitness Signature Series Chest Press Instructions', 'YVbiDGkZyx0'),
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Développé incliné aux haltères',
    category: 'poids libre',
    equipment: 'Banc inclinable (30°) + haltères',
    primaryMuscles: [M.Chest],
    secondaryMuscles: [M.FrontDelts, M.Triceps],
    instructions: [
      'Incline le banc à environ 30°.',
      'Haltères au-dessus de la poitrine, omoplates serrées, pieds au sol.',
      'Descends les haltères sur les côtés du haut des pecs, coudes à ~45° du buste.',
      'Pousse en rapprochant légèrement les haltères, sans les cogner.',
    ],
    commonMistakes: ['Banc trop incliné (> 45°)', 'Coudes à 90° du corps', 'Rebond en bas'],
    video: video(SH, 'How To: Dumbbell Incline Press | 3 GOLDEN RULES (MADE BETTER!)', 'hChjZQhX1Ls'),
  },
  {
    id: 'pec-deck',
    name: 'Pec deck (butterfly)',
    category: 'machine',
    equipment: 'Machine pec deck / butterfly',
    primaryMuscles: [M.Chest],
    secondaryMuscles: [M.FrontDelts],
    instructions: [
      'Poignées à hauteur des épaules, coudes légèrement fléchis et fixes.',
      'Rapproche les bras en arc de cercle en serrant les pectoraux.',
      'Reviens lentement jusqu\'à un étirement confortable.',
    ],
    commonMistakes: ['Pousser avec les bras au lieu de serrer', 'Ouvrir trop loin en arrière'],
    video: video(LL, 'How To: Pec Deck Machine Fly', '-DZXcuPi4vk'),
  },
  {
    id: 'cable-crossover',
    name: 'Écarté à la poulie vis-à-vis',
    category: 'poulie',
    equipment: 'Poulies vis-à-vis (crossover)',
    primaryMuscles: [M.Chest],
    secondaryMuscles: [M.FrontDelts],
    instructions: [
      'Poulies réglées à hauteur d\'épaules, un pas en avant, buste légèrement penché.',
      'Bras légèrement fléchis, ramène les mains devant le bas de la poitrine.',
      'Marque 1 s de contraction puis reviens lentement.',
    ],
    commonMistakes: ['Trop de charge qui fait plier les coudes', 'Balancer le buste'],
    video: video(SH, 'How To: Cable Fly (High-To-Low) || 3 GOLDEN RULES', '8Um35Es-ROE'),
  },
  // ---------- Dos ----------
  {
    id: 'lat-pulldown',
    name: 'Tirage vertical (lat pulldown)',
    category: 'machine',
    equipment: 'Poste de tirage vertical, barre large',
    primaryMuscles: [M.Lats],
    secondaryMuscles: [M.Biceps, M.UpperBack, M.RearDelts],
    instructions: [
      'Cale les cuisses sous les boudins, mains un peu plus larges que les épaules.',
      'Poitrine sortie, tire la barre vers le haut de la poitrine en pensant « coudes vers les hanches ».',
      'Remonte lentement jusqu\'à bras tendus pour étirer les dorsaux.',
    ],
    commonMistakes: ['Tirer derrière la nuque', 'Se pencher très en arrière', 'Tirer avec les biceps'],
    video: video(LL, 'How To Do A Lat Pulldown | Exercise Demonstration Video and Guide', 'GL3h256d6JM'),
  },
  {
    id: 'seated-cable-row',
    name: 'Rowing assis à la poulie basse',
    category: 'poulie',
    equipment: 'Poulie basse, poignée triangle',
    primaryMuscles: [M.UpperBack, M.Lats],
    secondaryMuscles: [M.Biceps, M.RearDelts],
    instructions: [
      'Assis, pieds sur les cales, genoux légèrement fléchis, dos droit.',
      'Tire la poignée vers le nombril en serrant les omoplates.',
      'Reviens en laissant les épaules s\'avancer légèrement, sans arrondir le bas du dos.',
    ],
    commonMistakes: ['Balancer le buste d\'avant en arrière', 'Hausser les épaules'],
    video: video(LL, 'How To Do A NEUTRAL GRIP SEATED CABLE ROW | Exercise Demonstration Video and Guide', 'xjlz8lRXOOI'),
  },
  {
    id: 'machine-row',
    name: 'Rowing à la machine (appui poitrine)',
    category: 'machine',
    equipment: 'Machine rowing avec appui pectoral',
    primaryMuscles: [M.UpperBack],
    secondaryMuscles: [M.Lats, M.RearDelts, M.Biceps],
    instructions: [
      'Règle l\'appui pour atteindre les poignées bras tendus.',
      'Poitrine contre l\'appui, tire en amenant les coudes en arrière.',
      'Serre les omoplates 1 s, reviens lentement.',
    ],
    commonMistakes: ['Décoller la poitrine de l\'appui', 'Amplitude partielle'],
    video: video(LL, 'How To Do A MACHINE LOW ROW (Hammer Strength) | Exercise Demonstration Video and Guide', '9ZZjoyYr-Oo'),
  },
  {
    id: 'back-extension',
    name: 'Extension lombaire au banc à 45°',
    category: 'poids du corps',
    equipment: 'Banc à lombaires 45°',
    primaryMuscles: [M.LowerBack, M.Glutes],
    secondaryMuscles: [M.Hamstrings],
    instructions: [
      'Bord du coussin au niveau des hanches, chevilles calées.',
      'Descends le buste dos neutre, puis remonte en serrant les fessiers.',
      'Arrête-toi quand le corps est aligné, sans hyper-extension.',
    ],
    commonMistakes: ['Cambrer fort en haut', 'Mouvement rapide et balancé'],
    video: video(LL, 'How To: 45 Degree Back Extension With Weight Plate', 'KA2AuDQipSQ'),
  },
  // ---------- Épaules ----------
  {
    id: 'machine-shoulder-press',
    name: 'Développé épaules à la machine',
    category: 'machine',
    equipment: 'Machine shoulder press',
    primaryMuscles: [M.FrontDelts],
    secondaryMuscles: [M.SideDelts, M.Triceps],
    instructions: [
      'Poignées à hauteur du menton au départ, dos contre le dossier.',
      'Pousse vers le haut sans verrouiller les coudes.',
      'Redescends lentement jusqu\'à hauteur du menton.',
    ],
    commonMistakes: ['Cambrer le dos', 'Descendre trop bas trop vite'],
    video: video(LL, 'How To: Seated Machine Shoulder Press', 'Anu8s_nkNpM'),
  },
  {
    id: 'cable-lateral-raise',
    name: 'Élévations latérales (haltères ou poulie)',
    category: 'poulie',
    equipment: 'Haltères légers ou poulie basse',
    primaryMuscles: [M.SideDelts],
    secondaryMuscles: [],
    instructions: [
      'Debout, léger penché en avant, coudes légèrement fléchis.',
      'Monte les bras sur les côtés jusqu\'à hauteur d\'épaules, « en écartant les murs ».',
      'Redescends en 2-3 s. Charge légère, beaucoup de reps.',
    ],
    commonMistakes: ['Élan du buste', 'Hausser les trapèzes', 'Trop lourd'],
    video: video(LL, 'How To: Standing Cable Lateral Raise', 'Z9KwFXXxkKQ'),
  },
  {
    id: 'reverse-pec-deck',
    name: 'Oiseau à la machine (reverse pec deck)',
    category: 'machine',
    equipment: 'Machine pec deck en position inversée',
    primaryMuscles: [M.RearDelts],
    secondaryMuscles: [M.UpperBack],
    instructions: [
      'Face à la machine, poignées à hauteur d\'épaules.',
      'Ouvre les bras vers l\'arrière, coudes légèrement fléchis.',
      'Reviens lentement sans laisser les charges se toucher.',
    ],
    commonMistakes: ['Serrer les omoplates au lieu d\'ouvrir les bras', 'Trop lourd'],
    video: video(LL, 'How To: Reverse Pec Deck Machine Fly', 'Y7ZKBP5bMwg'),
  },
  // ---------- Bras ----------
  {
    id: 'cable-curl',
    name: 'Curl biceps à la poulie',
    category: 'poulie',
    equipment: 'Poulie basse, barre droite ou EZ',
    primaryMuscles: [M.Biceps],
    secondaryMuscles: [M.Forearms],
    instructions: [
      'Debout face à la poulie, coudes collés au corps.',
      'Fléchis les coudes sans les avancer.',
      'Redescends lentement jusqu\'à bras tendus.',
    ],
    commonMistakes: ['Balancer le dos', 'Avancer les coudes'],
    video: video(LL, 'How To Do A STANDING BICEP CABLE CURL WITH STRAIGHT BAR | Exercise Demonstration Video and Guide', '_hRnRorKRWs'),
  },
  {
    id: 'incline-dumbbell-curl',
    name: 'Curl incliné aux haltères',
    category: 'poids libre',
    equipment: 'Banc incliné (45-60°) + haltères',
    primaryMuscles: [M.Biceps],
    secondaryMuscles: [M.Forearms],
    instructions: [
      'Assis sur banc incliné, bras pendants derrière le buste.',
      'Monte les haltères en gardant les coudes immobiles.',
      'Redescends complètement pour étirer le biceps.',
    ],
    commonMistakes: ['Avancer les épaules', 'Demi-répétitions'],
    video: video(LL, 'How To Do An INCLINE DUMBBELL CURL | Exercise Demonstration Video and Guide', '5uAAU3sUURA'),
  },
  {
    id: 'triceps-pushdown',
    name: 'Extension triceps à la poulie haute',
    category: 'poulie',
    equipment: 'Poulie haute, corde ou barre',
    primaryMuscles: [M.Triceps],
    secondaryMuscles: [],
    instructions: [
      'Coudes collés au corps, buste légèrement penché.',
      'Pousse vers le bas jusqu\'à bras tendus en écartant la corde en fin de mouvement.',
      'Remonte jusqu\'à ~90° sans décoller les coudes.',
    ],
    commonMistakes: ['Coudes qui bougent', 'Utiliser le poids du corps'],
    video: video(LL, 'How To Do A Standing Cable Tricep Pushdown With Rope | Exercise Demonstration Video and Guide', 'xJTTLIHA8Q8'),
  },
  {
    id: 'overhead-cable-extension',
    name: 'Extension triceps au-dessus de la tête (poulie)',
    category: 'poulie',
    equipment: 'Poulie, corde',
    primaryMuscles: [M.Triceps],
    secondaryMuscles: [],
    instructions: [
      'Dos à la poulie, corde derrière la tête, un pied devant.',
      'Tends les bras vers l\'avant et le haut.',
      'Reviens lentement en étirant le triceps derrière la tête.',
    ],
    commonMistakes: ['Coudes qui s\'écartent beaucoup', 'Cambrer le dos'],
    video: video(JN, 'overhead cable triceps extension'),
  },
  // ---------- Jambes ----------
  {
    id: 'leg-press',
    name: 'Presse à cuisses',
    category: 'machine',
    equipment: 'Presse à cuisses 45°',
    primaryMuscles: [M.Quads, M.Glutes],
    secondaryMuscles: [M.Hamstrings],
    instructions: [
      'Pieds largeur d\'épaules au milieu de la plateforme.',
      'Déverrouille, descends jusqu\'à ce que les genoux soient vers la poitrine sans décoller le bas du dos.',
      'Pousse avec les talons et le milieu du pied, sans verrouiller les genoux.',
    ],
    commonMistakes: ['Fesses qui décollent en bas', 'Genoux qui rentrent', 'Verrouiller les genoux'],
    video: video('Men\'s Health Muscle', 'How To PROPERLY Leg Press For Muscle Gain | Eb & Swole | Men\'s Health Muscle', 'ei-GOc_ki_w'),
  },
  {
    id: 'hack-squat',
    name: 'Squat guidé (Smith machine ou hack squat)',
    category: 'machine',
    equipment: 'Smith machine ou machine hack squat',
    primaryMuscles: [M.Quads, M.Glutes],
    secondaryMuscles: [M.Hamstrings, M.LowerBack],
    instructions: [
      'Pieds légèrement en avant de la barre, largeur d\'épaules.',
      'Descends en contrôlant jusqu\'à cuisses au moins parallèles.',
      'Remonte en poussant le sol, genoux dans l\'axe des pieds.',
    ],
    commonMistakes: ['Talons qui décollent', 'Dos qui s\'arrondit en bas'],
    video: video(LL, 'How To Do A MACHINE HACK SQUAT | Exercise Demonstration Video and Guide', 'VY8ko6ecfso'),
  },
  {
    id: 'leg-extension',
    name: 'Leg extension',
    category: 'machine',
    equipment: 'Machine leg extension',
    primaryMuscles: [M.Quads],
    secondaryMuscles: [],
    instructions: [
      'Genoux alignés avec l\'axe de la machine, boudin au-dessus des chevilles.',
      'Tends les jambes, marque 1 s en haut.',
      'Redescends lentement.',
    ],
    commonMistakes: ['Élan', 'Soulever les fesses du siège'],
    video: video(LL, 'How To Do A Leg Extension | Exercise Demonstration Video and Guide', 'gI0cn4DMFFI'),
  },
  {
    id: 'seated-leg-curl',
    name: 'Leg curl assis',
    category: 'machine',
    equipment: 'Machine leg curl assis (ou allongé)',
    primaryMuscles: [M.Hamstrings],
    secondaryMuscles: [M.Calves],
    instructions: [
      'Genoux alignés avec l\'axe, cale-cuisse bien serré.',
      'Fléchis les jambes au maximum.',
      'Remonte lentement jusqu\'à jambes tendues.',
    ],
    commonMistakes: ['Amplitude partielle', 'Hanches qui se soulèvent'],
    video: video('SilverSneakers', 'Beginner\'s Guide: Seated Leg Curl', 't9sTSr-JYSs'),
  },
  {
    id: 'romanian-deadlift',
    name: 'Soulevé de terre jambes tendues (roumain) aux haltères',
    category: 'poids libre',
    equipment: 'Haltères ou barre',
    primaryMuscles: [M.Hamstrings, M.Glutes],
    secondaryMuscles: [M.LowerBack, M.Forearms],
    instructions: [
      'Debout, genoux légèrement fléchis, charges contre les cuisses.',
      'Pousse les hanches en arrière, dos neutre, charges qui glissent le long des jambes.',
      'Descends jusqu\'à l\'étirement des ischios (mi-tibia environ), puis remonte en poussant les hanches vers l\'avant.',
    ],
    commonMistakes: ['Dos arrondi', 'Plier les genoux comme un squat', 'Charges loin des jambes'],
    video: video(LL, 'How To Do A BARBELL ROMANIAN DEADLIFT | Exercise Demonstration Video and Guide', '5jO4u1HFkTA'),
  },
  {
    id: 'hip-thrust-machine',
    name: 'Hip thrust (machine ou barre)',
    category: 'machine',
    equipment: 'Machine hip thrust ou banc + barre',
    primaryMuscles: [M.Glutes],
    secondaryMuscles: [M.Hamstrings],
    instructions: [
      'Haut du dos contre le banc, pieds à plat, tibias verticaux en haut.',
      'Pousse le bassin vers le haut en serrant les fessiers, menton rentré.',
      'Redescends contrôlé.',
    ],
    commonMistakes: ['Cambrer le bas du dos', 'Pieds trop loin'],
    video: video(LL, 'How To Do A MACHINE HIP THRUST (Matrix Glute Trainer) | Exercise Demonstration Video and Guide', '_jPpHwTzGTs'),
  },
  {
    id: 'standing-calf-raise',
    name: 'Mollets debout (machine)',
    category: 'machine',
    equipment: 'Machine mollets debout ou presse à cuisses',
    primaryMuscles: [M.Calves],
    secondaryMuscles: [],
    instructions: [
      'Avant du pied sur la marche, talons dans le vide.',
      'Descends les talons au maximum (pause 1-2 s en étirement).',
      'Monte le plus haut possible.',
    ],
    commonMistakes: ['Rebondir', 'Amplitude réduite'],
    video: video(RP, 'calf raise'),
  },
  // ---------- Abdos ----------
  {
    id: 'cable-crunch',
    name: 'Crunch à la poulie haute',
    category: 'poulie',
    equipment: 'Poulie haute, corde',
    primaryMuscles: [M.Abs],
    secondaryMuscles: [],
    instructions: [
      'À genoux face à la poulie, corde au niveau du front.',
      'Enroule la colonne en amenant les coudes vers les cuisses.',
      'Remonte lentement, les hanches restent fixes.',
    ],
    commonMistakes: ['Tirer avec les bras', 'Bouger les hanches'],
    video: video(LL, 'How To Do A KNEELING CABLE CRUNCH | Exercise Demonstration Video and Guide', 'kc0PRn372lo'),
  },
  {
    id: 'plank',
    name: 'Gainage (planche)',
    category: 'poids du corps',
    equipment: 'Tapis',
    primaryMuscles: [M.Abs],
    secondaryMuscles: [M.LowerBack, M.Glutes],
    instructions: [
      'Avant-bras au sol sous les épaules, corps aligné.',
      'Serre fessiers et abdos, respire normalement.',
      'Tiens 30 à 60 s.',
    ],
    commonMistakes: ['Bassin trop haut ou qui s\'affaisse', 'Bloquer la respiration'],
    video: video(LL, 'How To Do A Forearm Plank | Exercise Demonstration Video and Guide', 's6coxb732BA'),
  },
  // ---------- Cardio ----------
  {
    id: 'incline-walk',
    name: 'Marche inclinée sur tapis',
    category: 'cardio',
    equipment: 'Tapis de course',
    primaryMuscles: [M.Cardio],
    secondaryMuscles: [M.Glutes, M.Calves],
    instructions: [
      'Inclinaison 8-12 %, vitesse 4,5-5,5 km/h.',
      'Ne te tiens pas aux barres.',
      'Zone 2 : tu peux parler en phrases complètes.',
    ],
    commonMistakes: ['Se tenir aux poignées', 'Aller trop vite et perdre la zone 2'],
    video: video(SH, 'incline treadmill walk'),
  },
  {
    id: 'rowing-machine',
    name: 'Rameur',
    category: 'cardio',
    equipment: 'Rameur (type Concept2)',
    primaryMuscles: [M.Cardio],
    secondaryMuscles: [M.Lats, M.Quads, M.UpperBack],
    instructions: [
      'Ordre de poussée : jambes, puis buste, puis bras.',
      'Retour : bras, buste, jambes.',
      'Résistance 4-6, cadence 20-26 coups/min.',
    ],
    commonMistakes: ['Tirer avec les bras en premier', 'Résistance au maximum'],
    video: video('ErgFit (Concept2 NZ)', 'Basics of the Concept2 Rowing Technique', 'JunqWhTXTJs'),
  },
  {
    id: 'stationary-bike-intervals',
    name: 'Vélo : intervalles',
    category: 'cardio',
    equipment: 'Vélo d\'appartement / spinning',
    primaryMuscles: [M.Cardio],
    secondaryMuscles: [M.Quads],
    instructions: [
      '5 min d\'échauffement facile.',
      '8 à 10 × (30 s intense / 90 s facile).',
      '5 min de retour au calme.',
    ],
    commonMistakes: ['Intensité trop basse sur les efforts', 'Sauter l\'échauffement'],
    video: video(GCN, 'HIIT Workout - High Intensity Intervals | GCN 25 Minute Bike Session', 'QuKEyPhRrMM'),
  },
];

/** Exercices faisables sans aucun matériel (un tapis, une chaise ou une marche suffisent). */
const NO_GEAR: ReadonlySet<string> = new Set([
  'burpee', 'air-squat', 'push-up', 'mountain-climber', 'walking-lunge', 'sit-up', 'plank',
  ...BODYWEIGHT_EXERCISES.map((e) => e.id),
  ...STRETCH_EXERCISES.map((e) => e.id),
  ...CORE_NO_GEAR_IDS,
]);

const gearOf = (e: ExerciseSource): Gear => {
  if (e.category === 'élastique') return 'band';
  return NO_GEAR.has(e.id) ? 'none' : 'equipment';
};

const SOURCES: ExerciseSource[] = [
  ...GYM_EXERCISES.map((e): ExerciseSource => ({ ...e, discipline: e.category === 'cardio' ? 'cardio' : 'musculation' })),
  ...CROSSFIT_EXERCISES,
  ...ENDURANCE_EXERCISES,
  ...BAND_EXERCISES,
  ...BODYWEIGHT_EXERCISES,
  ...CORE_EXERCISES,
  ...STRETCH_EXERCISES,
];

/** Catalogue complet : chaque exercice avec son matériel et ses alternatives. */
export const EXERCISES: Exercise[] = withAlternatives(SOURCES.map((e) => ({ ...e, gear: gearOf(e) })));
