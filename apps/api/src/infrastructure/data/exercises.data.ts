import { withAlternatives } from '../../domain/alternatives';
import { Exercise, ExerciseSource, Gear, Muscle as M } from '../../domain/exercise';
import { CROSSFIT_EXERCISES, ENDURANCE_EXERCISES, GCN, LL, SH, mk } from './exercises-extra.data';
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

const GYM_EXERCISES: ExerciseSource[] = [
  // ---------- Pectoraux ----------
  mk('machine-chest-press', 'Développé couché à la machine (chest press)', 'musculation', 'machine', 'Machine chest press convergente',
    [M.Chest], [M.FrontDelts, M.Triceps],
    ['Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine.', 'Dos collé au dossier, omoplates serrées et basses.', 'Pousse en expirant jusqu\'à bras presque tendus, sans verrouiller les coudes.', 'Reviens lentement (2-3 s) jusqu\'à sentir l\'étirement des pectoraux.'],
    ['Siège trop haut (travail des épaules)', 'Décoller les épaules du dossier', 'Amplitude trop courte'], 'Life Fitness / Hammer Strength', 'Life Fitness Signature Series Chest Press Instructions', 'YVbiDGkZyx0'),
  mk('incline-dumbbell-press', 'Développé incliné aux haltères', 'musculation', 'poids libre', 'Banc inclinable (30°) + haltères',
    [M.Chest], [M.FrontDelts, M.Triceps],
    ['Incline le banc à environ 30°.', 'Haltères au-dessus de la poitrine, omoplates serrées, pieds au sol.', 'Descends les haltères sur les côtés du haut des pecs, coudes à ~45° du buste.', 'Pousse en rapprochant légèrement les haltères, sans les cogner.'],
    ['Banc trop incliné (> 45°)', 'Coudes à 90° du corps', 'Rebond en bas'], SH, 'How To: Dumbbell Incline Press | 3 GOLDEN RULES (MADE BETTER!)', 'hChjZQhX1Ls'),
  mk('pec-deck', 'Pec deck (butterfly)', 'musculation', 'machine', 'Machine pec deck / butterfly',
    [M.Chest], [M.FrontDelts],
    ['Poignées à hauteur des épaules, coudes légèrement fléchis et fixes.', 'Rapproche les bras en arc de cercle en serrant les pectoraux.', 'Reviens lentement jusqu\'à un étirement confortable.'],
    ['Pousser avec les bras au lieu de serrer', 'Ouvrir trop loin en arrière'], LL, 'How To: Pec Deck Machine Fly', '-DZXcuPi4vk'),
  mk('cable-crossover', 'Écarté à la poulie vis-à-vis', 'musculation', 'poulie', 'Poulies vis-à-vis (crossover)',
    [M.Chest], [M.FrontDelts],
    ['Poulies réglées à hauteur d\'épaules, un pas en avant, buste légèrement penché.', 'Bras légèrement fléchis, ramène les mains devant le bas de la poitrine.', 'Marque 1 s de contraction puis reviens lentement.'],
    ['Trop de charge qui fait plier les coudes', 'Balancer le buste'], SH, 'How To: Cable Fly (High-To-Low) || 3 GOLDEN RULES', '8Um35Es-ROE'),
  // ---------- Dos ----------
  mk('lat-pulldown', 'Tirage vertical (lat pulldown)', 'musculation', 'machine', 'Poste de tirage vertical, barre large',
    [M.Lats], [M.Biceps, M.UpperBack, M.RearDelts],
    ['Cale les cuisses sous les boudins, mains un peu plus larges que les épaules.', 'Poitrine sortie, tire la barre vers le haut de la poitrine en pensant « coudes vers les hanches ».', 'Remonte lentement jusqu\'à bras tendus pour étirer les dorsaux.'],
    ['Tirer derrière la nuque', 'Se pencher très en arrière', 'Tirer avec les biceps'], LL, 'How To Do A Lat Pulldown | Exercise Demonstration Video and Guide', 'GL3h256d6JM'),
  mk('seated-cable-row', 'Rowing assis à la poulie basse', 'musculation', 'poulie', 'Poulie basse, poignée triangle',
    [M.UpperBack, M.Lats], [M.Biceps, M.RearDelts],
    ['Assis, pieds sur les cales, genoux légèrement fléchis, dos droit.', 'Tire la poignée vers le nombril en serrant les omoplates.', 'Reviens en laissant les épaules s\'avancer légèrement, sans arrondir le bas du dos.'],
    ['Balancer le buste d\'avant en arrière', 'Hausser les épaules'], LL, 'How To Do A NEUTRAL GRIP SEATED CABLE ROW | Exercise Demonstration Video and Guide', 'xjlz8lRXOOI'),
  mk('machine-row', 'Rowing à la machine (appui poitrine)', 'musculation', 'machine', 'Machine rowing avec appui pectoral',
    [M.UpperBack], [M.Lats, M.RearDelts, M.Biceps],
    ['Règle l\'appui pour atteindre les poignées bras tendus.', 'Poitrine contre l\'appui, tire en amenant les coudes en arrière.', 'Serre les omoplates 1 s, reviens lentement.'],
    ['Décoller la poitrine de l\'appui', 'Amplitude partielle'], LL, 'How To Do A MACHINE LOW ROW (Hammer Strength) | Exercise Demonstration Video and Guide', '9ZZjoyYr-Oo'),
  mk('back-extension', 'Extension lombaire au banc à 45°', 'musculation', 'poids du corps', 'Banc à lombaires 45°',
    [M.LowerBack, M.Glutes], [M.Hamstrings],
    ['Bord du coussin au niveau des hanches, chevilles calées.', 'Descends le buste dos neutre, puis remonte en serrant les fessiers.', 'Arrête-toi quand le corps est aligné, sans hyper-extension.'],
    ['Cambrer fort en haut', 'Mouvement rapide et balancé'], LL, 'How To: 45 Degree Back Extension With Weight Plate', 'KA2AuDQipSQ'),
  // ---------- Épaules ----------
  mk('machine-shoulder-press', 'Développé épaules à la machine', 'musculation', 'machine', 'Machine shoulder press',
    [M.FrontDelts], [M.SideDelts, M.Triceps],
    ['Poignées à hauteur du menton au départ, dos contre le dossier.', 'Pousse vers le haut sans verrouiller les coudes.', 'Redescends lentement jusqu\'à hauteur du menton.'],
    ['Cambrer le dos', 'Descendre trop bas trop vite'], LL, 'How To: Seated Machine Shoulder Press', 'Anu8s_nkNpM'),
  mk('cable-lateral-raise', 'Élévations latérales (haltères ou poulie)', 'musculation', 'poulie', 'Haltères légers ou poulie basse',
    [M.SideDelts], [],
    ['Debout, léger penché en avant, coudes légèrement fléchis.', 'Monte les bras sur les côtés jusqu\'à hauteur d\'épaules, « en écartant les murs ».', 'Redescends en 2-3 s. Charge légère, beaucoup de reps.'],
    ['Élan du buste', 'Hausser les trapèzes', 'Trop lourd'], LL, 'How To: Standing Cable Lateral Raise', 'Z9KwFXXxkKQ'),
  mk('reverse-pec-deck', 'Oiseau à la machine (reverse pec deck)', 'musculation', 'machine', 'Machine pec deck en position inversée',
    [M.RearDelts], [M.UpperBack],
    ['Face à la machine, poignées à hauteur d\'épaules.', 'Ouvre les bras vers l\'arrière, coudes légèrement fléchis.', 'Reviens lentement sans laisser les charges se toucher.'],
    ['Serrer les omoplates au lieu d\'ouvrir les bras', 'Trop lourd'], LL, 'How To: Reverse Pec Deck Machine Fly', 'Y7ZKBP5bMwg'),
  // ---------- Bras ----------
  mk('cable-curl', 'Curl biceps à la poulie', 'musculation', 'poulie', 'Poulie basse, barre droite ou EZ',
    [M.Biceps], [M.Forearms],
    ['Debout face à la poulie, coudes collés au corps.', 'Fléchis les coudes sans les avancer.', 'Redescends lentement jusqu\'à bras tendus.'],
    ['Balancer le dos', 'Avancer les coudes'], LL, 'How To Do A STANDING BICEP CABLE CURL WITH STRAIGHT BAR | Exercise Demonstration Video and Guide', '_hRnRorKRWs'),
  mk('incline-dumbbell-curl', 'Curl incliné aux haltères', 'musculation', 'poids libre', 'Banc incliné (45-60°) + haltères',
    [M.Biceps], [M.Forearms],
    ['Assis sur banc incliné, bras pendants derrière le buste.', 'Monte les haltères en gardant les coudes immobiles.', 'Redescends complètement pour étirer le biceps.'],
    ['Avancer les épaules', 'Demi-répétitions'], LL, 'How To Do An INCLINE DUMBBELL CURL | Exercise Demonstration Video and Guide', '5uAAU3sUURA'),
  mk('triceps-pushdown', 'Extension triceps à la poulie haute', 'musculation', 'poulie', 'Poulie haute, corde ou barre',
    [M.Triceps], [],
    ['Coudes collés au corps, buste légèrement penché.', 'Pousse vers le bas jusqu\'à bras tendus en écartant la corde en fin de mouvement.', 'Remonte jusqu\'à ~90° sans décoller les coudes.'],
    ['Coudes qui bougent', 'Utiliser le poids du corps'], LL, 'How To Do A Standing Cable Tricep Pushdown With Rope | Exercise Demonstration Video and Guide', 'xJTTLIHA8Q8'),
  mk('overhead-cable-extension', 'Extension triceps au-dessus de la tête (poulie)', 'musculation', 'poulie', 'Poulie, corde',
    [M.Triceps], [],
    ['Dos à la poulie, corde derrière la tête, un pied devant.', 'Tends les bras vers l\'avant et le haut.', 'Reviens lentement en étirant le triceps derrière la tête.'],
    ['Coudes qui s\'écartent beaucoup', 'Cambrer le dos'], 'Testosterone Nation', 'Overhead Cable Triceps Extension', '6GPGJaWi5aY'),
  // ---------- Jambes ----------
  mk('leg-press', 'Presse à cuisses', 'musculation', 'machine', 'Presse à cuisses 45°',
    [M.Quads, M.Glutes], [M.Hamstrings],
    ['Pieds largeur d\'épaules au milieu de la plateforme.', 'Déverrouille, descends jusqu\'à ce que les genoux soient vers la poitrine sans décoller le bas du dos.', 'Pousse avec les talons et le milieu du pied, sans verrouiller les genoux.'],
    ['Fesses qui décollent en bas', 'Genoux qui rentrent', 'Verrouiller les genoux'], 'Men\'s Health Muscle', 'How To PROPERLY Leg Press For Muscle Gain | Eb & Swole | Men\'s Health Muscle', 'ei-GOc_ki_w'),
  mk('hack-squat', 'Squat guidé (Smith machine ou hack squat)', 'musculation', 'machine', 'Smith machine ou machine hack squat',
    [M.Quads, M.Glutes], [M.Hamstrings, M.LowerBack],
    ['Pieds légèrement en avant de la barre, largeur d\'épaules.', 'Descends en contrôlant jusqu\'à cuisses au moins parallèles.', 'Remonte en poussant le sol, genoux dans l\'axe des pieds.'],
    ['Talons qui décollent', 'Dos qui s\'arrondit en bas'], LL, 'How To Do A MACHINE HACK SQUAT | Exercise Demonstration Video and Guide', 'VY8ko6ecfso'),
  mk('leg-extension', 'Leg extension', 'musculation', 'machine', 'Machine leg extension',
    [M.Quads], [],
    ['Genoux alignés avec l\'axe de la machine, boudin au-dessus des chevilles.', 'Tends les jambes, marque 1 s en haut.', 'Redescends lentement.'],
    ['Élan', 'Soulever les fesses du siège'], LL, 'How To Do A Leg Extension | Exercise Demonstration Video and Guide', 'gI0cn4DMFFI'),
  mk('seated-leg-curl', 'Leg curl assis', 'musculation', 'machine', 'Machine leg curl assis (ou allongé)',
    [M.Hamstrings], [M.Calves],
    ['Genoux alignés avec l\'axe, cale-cuisse bien serré.', 'Fléchis les jambes au maximum.', 'Remonte lentement jusqu\'à jambes tendues.'],
    ['Amplitude partielle', 'Hanches qui se soulèvent'], 'SilverSneakers', 'Beginner\'s Guide: Seated Leg Curl', 't9sTSr-JYSs'),
  mk('romanian-deadlift', 'Soulevé de terre jambes tendues (roumain) aux haltères', 'musculation', 'poids libre', 'Haltères ou barre',
    [M.Hamstrings, M.Glutes], [M.LowerBack, M.Forearms],
    ['Debout, genoux légèrement fléchis, charges contre les cuisses.', 'Pousse les hanches en arrière, dos neutre, charges qui glissent le long des jambes.', 'Descends jusqu\'à l\'étirement des ischios (mi-tibia environ), puis remonte en poussant les hanches vers l\'avant.'],
    ['Dos arrondi', 'Plier les genoux comme un squat', 'Charges loin des jambes'], LL, 'How To Do A BARBELL ROMANIAN DEADLIFT | Exercise Demonstration Video and Guide', '5jO4u1HFkTA'),
  mk('hip-thrust-machine', 'Hip thrust (machine ou barre)', 'musculation', 'machine', 'Machine hip thrust ou banc + barre',
    [M.Glutes], [M.Hamstrings],
    ['Haut du dos contre le banc, pieds à plat, tibias verticaux en haut.', 'Pousse le bassin vers le haut en serrant les fessiers, menton rentré.', 'Redescends contrôlé.'],
    ['Cambrer le bas du dos', 'Pieds trop loin'], LL, 'How To Do A MACHINE HIP THRUST (Matrix Glute Trainer) | Exercise Demonstration Video and Guide', '_jPpHwTzGTs'),
  mk('standing-calf-raise', 'Mollets debout (machine)', 'musculation', 'machine', 'Machine mollets debout ou presse à cuisses',
    [M.Calves], [],
    ['Avant du pied sur la marche, talons dans le vide.', 'Descends les talons au maximum (pause 1-2 s en étirement).', 'Monte le plus haut possible.'],
    ['Rebondir', 'Amplitude réduite'], RP, 'calf raise'),
  // ---------- Abdos ----------
  mk('cable-crunch', 'Crunch à la poulie haute', 'musculation', 'poulie', 'Poulie haute, corde',
    [M.Abs], [],
    ['À genoux face à la poulie, corde au niveau du front.', 'Enroule la colonne en amenant les coudes vers les cuisses.', 'Remonte lentement, les hanches restent fixes.'],
    ['Tirer avec les bras', 'Bouger les hanches'], LL, 'How To Do A KNEELING CABLE CRUNCH | Exercise Demonstration Video and Guide', 'kc0PRn372lo'),
  mk('plank', 'Gainage (planche)', 'musculation', 'poids du corps', 'Tapis',
    [M.Abs], [M.LowerBack, M.Glutes],
    ['Avant-bras au sol sous les épaules, corps aligné.', 'Serre fessiers et abdos, respire normalement.', 'Tiens 30 à 60 s.'],
    ['Bassin trop haut ou qui s\'affaisse', 'Bloquer la respiration'], LL, 'How To Do A Forearm Plank | Exercise Demonstration Video and Guide', 's6coxb732BA'),
  // ---------- Cardio ----------
  mk('incline-walk', 'Marche inclinée sur tapis', 'cardio', 'cardio', 'Tapis de course',
    [M.Cardio], [M.Glutes, M.Calves],
    ['Inclinaison 8-12 %, vitesse 4,5-5,5 km/h.', 'Ne te tiens pas aux barres.', 'Zone 2 : tu peux parler en phrases complètes.'],
    ['Se tenir aux poignées', 'Aller trop vite et perdre la zone 2'], SH, 'incline treadmill walk'),
  mk('rowing-machine', 'Rameur', 'cardio', 'cardio', 'Rameur (type Concept2)',
    [M.Cardio], [M.Lats, M.Quads, M.UpperBack],
    ['Ordre de poussée : jambes, puis buste, puis bras.', 'Retour : bras, buste, jambes.', 'Résistance 4-6, cadence 20-26 coups/min.'],
    ['Tirer avec les bras en premier', 'Résistance au maximum'], 'ErgFit (Concept2 NZ)', 'Basics of the Concept2 Rowing Technique', 'JunqWhTXTJs'),
  mk('stationary-bike-intervals', 'Vélo : intervalles', 'cardio', 'cardio', 'Vélo d\'appartement / spinning',
    [M.Cardio], [M.Quads],
    ['5 min d\'échauffement facile.', '8 à 10 × (30 s intense / 90 s facile).', '5 min de retour au calme.'],
    ['Intensité trop basse sur les efforts', 'Sauter l\'échauffement'], GCN, 'HIIT Workout - High Intensity Intervals | GCN 25 Minute Bike Session', 'QuKEyPhRrMM'),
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
  ...GYM_EXERCISES,
  ...CROSSFIT_EXERCISES,
  ...ENDURANCE_EXERCISES,
  ...BAND_EXERCISES,
  ...BODYWEIGHT_EXERCISES,
  ...CORE_EXERCISES,
  ...STRETCH_EXERCISES,
];

/** Catalogue complet : chaque exercice avec son matériel et ses alternatives. */
export const EXERCISES: Exercise[] = withAlternatives(SOURCES.map((e) => ({ ...e, gear: gearOf(e) })));
