import { ExerciseSource, Muscle as M } from '../../domain/exercise';
import { HH, LL, mk } from './exercises-extra.data';

/**
 * Abdos et gainage : grand droit (enroulement), obliques (rotation), anti-extension et anti-rotation (transverse).
 * Au poids du corps, aux élastiques et en salle, pour progresser en passant à une variante plus dure.
 * Vidéos : recherche ciblée sur des chaînes reconnues. Ne jamais inventer de youtubeId.
 */
const CM = 'Calisthenicmovement';
const JE = 'Jeremy Ethier';
const JN = 'Jeff Nippard';
const MAT = 'Aucun (tapis conseillé)';
const ALTERNATE = 'Alterne les côtés : chaque côté compte pour une rep.';

/** Faisables sans aucun matériel. */
const CORE_BODYWEIGHT: ExerciseSource[] = [
  mk('dead-bug', 'Dead bug', 'musculation', 'poids du corps', MAT,
    [M.Abs], [M.LowerBack],
    ['Sur le dos, bras tendus vers le plafond, hanches et genoux pliés à 90°.', 'Plaque le bas du dos au sol en expirant et garde-le collé tout du long.', 'Descends lentement un bras derrière la tête et la jambe opposée vers le sol, sans les poser.', `Reviens au centre. ${ALTERNATE}`],
    ['Bas du dos qui se décolle', 'Aller trop vite', 'Bloquer la respiration'], HH, 'How to Do a Dead Bug: A Guide from Physical Therapists', 'GbSC02oU3To'),
  mk('hollow-hold', 'Hollow body (position creuse)', 'musculation', 'poids du corps', MAT,
    [M.Abs], [M.FrontDelts],
    ['Sur le dos, plaque le bas du dos au sol.', 'Décolle les épaules et les jambes tendues, bras le long des oreilles.', 'Ton corps forme une banane : seul le bas du dos touche le sol.', 'Trop dur : plie les genoux ou garde les bras le long du corps.'],
    ['Creux dans le bas du dos', 'Tirer sur la nuque', 'Jambes trop basses pour son niveau'], LL, 'How To Do A HOLLOW BODY HOLD | Exercise Demonstration Video and Guide', 'qcwAB98I2Gc'),
  mk('reverse-crunch', 'Crunch inversé', 'musculation', 'poids du corps', MAT,
    [M.Abs], [],
    ['Sur le dos, bras au sol le long du corps, genoux pliés au-dessus des hanches.', 'Enroule le bassin pour amener les genoux vers la poitrine : les fesses décollent un peu.', 'Marque une pause en haut en expirant.', 'Redescends en 2-3 s sans laisser les pieds toucher le sol.'],
    ['Lancer les jambes avec l\'élan', 'Pousser avec les bras', 'Redescendre d\'un coup'], CM, 'reverse crunch'),
  mk('lying-leg-raise', 'Relevés de jambes allongé', 'musculation', 'poids du corps', MAT,
    [M.Abs], [],
    ['Sur le dos, mains sous les fesses ou le long du corps, jambes tendues.', 'Plaque le bas du dos au sol.', 'Monte les jambes jusqu\'à la verticale, puis enroule légèrement le bassin.', 'Redescends lentement, juste avant que le bas du dos ne se creuse.'],
    ['Dos qui se creuse en bas du mouvement', 'Balancer les jambes', 'Descendre trop bas pour son niveau'], LL, 'How To Do A LYING LEG RAISE | Exercise Demonstration Video and Guide', 'SuIxXbKnwx4'),
  mk('bicycle-crunch', 'Crunch vélo', 'musculation', 'poids du corps', MAT,
    [M.Obliques, M.Abs], [],
    ['Sur le dos, mains derrière la tête sans tirer, épaules décollées.', 'Ramène un genou et tourne le buste pour approcher le coude opposé.', 'Tends l\'autre jambe au ras du sol.', `Tourne depuis les côtes, lentement. ${ALTERNATE}`],
    ['Tirer sur la nuque', 'Pédaler vite sans tourner le buste', 'Bas du dos décollé'], LL, 'How To: Bicycle Crunch', 'uNmNvaNsu7w'),
  mk('side-plank', 'Gainage latéral', 'musculation', 'poids du corps', MAT,
    [M.Obliques], [M.Abs, M.Glutes],
    ['Sur le côté, avant-bras au sol sous l\'épaule, jambes tendues l\'une sur l\'autre.', 'Monte le bassin : tête, bassin et pieds alignés.', 'Tiens en respirant, puis change de côté.', 'Trop dur : genoux au sol. Plus dur : lève la jambe du dessus.'],
    ['Bassin qui tombe ou part en arrière', 'Épaule qui s\'écrase vers l\'oreille'], LL, 'How To Do A FOREARM SIDE PLANK | Exercise Demonstration Video and Guide', 'Zu4so2D2atM'),
  mk('bird-dog', 'Bird dog', 'musculation', 'poids du corps', MAT,
    [M.LowerBack, M.Abs], [M.Glutes],
    ['À quatre pattes, mains sous les épaules, genoux sous les hanches, dos plat.', 'Tends un bras devant et la jambe opposée derrière, sans bouger le bassin.', 'Tiens 2 s, ramène coude et genou sous toi.', `Imagine un verre d'eau posé sur ton dos. ${ALTERNATE}`],
    ['Bassin qui pivote', 'Cambrer en levant la jambe trop haut', 'Aller vite'], LL, 'How To Do The ALTERNATING BIRD DOG EXERCISE | Exercise Demonstration Video and Guide', 'pP-4wLHWZvA'),
  mk('plank-shoulder-tap', 'Planche touche d\'épaules', 'musculation', 'poids du corps', MAT,
    [M.Abs, M.Obliques], [M.FrontDelts],
    ['Position de pompe bras tendus, pieds un peu écartés.', 'Gaine-toi : fessiers et abdos serrés.', 'Touche l\'épaule opposée avec une main, sans que le bassin bouge.', `Repose la main et change. ${ALTERNATE}`],
    ['Bassin qui se balance', 'Pieds trop serrés au début', 'Fesses en l\'air'], LL, 'How To Do A STRAIGHT ARM PLANK TAP | Exercise Demonstration Video and Guide', 'WA90iUWD0IU'),
];

/** Élastiques et salle : la charge ou la tension monte au fil des semaines. */
const CORE_EQUIPPED: ExerciseSource[] = [
  mk('band-woodchop', 'Bûcheron à l\'élastique', 'musculation', 'élastique', 'Élastique à poignées, ancré en hauteur sur le côté',
    [M.Obliques], [M.Abs, M.FrontDelts],
    ['De profil, l\'élastique ancré en hauteur, poignée tenue à deux mains au-dessus de l\'épaule.', 'Bras presque tendus, tire en diagonale vers la hanche opposée.', 'Le mouvement part du buste qui tourne, les hanches suivent un peu.', 'Reviens lentement, puis change de côté.'],
    ['Tirer avec les bras seulement', 'Dos qui s\'arrondit', 'Revenir sans contrôle'], JE, 'resistance band woodchop'),
  mk('band-dead-bug', 'Dead bug à l\'élastique', 'musculation', 'élastique', 'Élastique à poignées ou en boucle, ancré bas derrière la tête',
    [M.Abs], [M.Lats, M.LowerBack],
    ['Sur le dos, tête vers l\'ancrage, bras tendus au-dessus de la poitrine qui tirent l\'élastique vers les hanches.', 'Hanches et genoux à 90°, bas du dos plaqué au sol.', 'Garde les bras fixes et tends une jambe puis l\'autre au ras du sol.', 'La tension de l\'élastique rend l\'anti-extension plus dure qu\'au poids du corps.'],
    ['Bras qui remontent', 'Bas du dos qui se décolle', 'Aller trop vite'], JE, 'banded dead bug'),
  mk('hanging-knee-raise', 'Relevés de genoux (chaise romaine)', 'musculation', 'poids du corps', 'Chaise romaine (station dips / abdos) ou barre de traction',
    [M.Abs], [M.Forearms],
    ['Avant-bras sur les appuis (ou suspendu à la barre), dos contre le dossier, épaules basses.', 'Enroule le bassin pour monter les genoux vers la poitrine.', 'Marque 1 s en haut.', 'Redescends lentement sans balancer. Plus dur : jambes tendues.'],
    ['Balancer avec l\'élan', 'Monter les genoux sans enrouler le bassin', 'Épaules aux oreilles'], LL, 'How To Do HANGING KNEE RAISES | Exercise Demonstration Video and Guide', 'dPwg1E_ygjc'),
  mk('ab-wheel-rollout', 'Roue abdominale', 'musculation', 'poids du corps', 'Roue abdominale (ou barre chargée de petits disques)',
    [M.Abs], [M.Lats, M.LowerBack],
    ['À genoux, mains sur la roue sous les épaules, dos légèrement arrondi.', 'Roule vers l\'avant en gardant les abdos serrés et le bassin rentré.', 'Va seulement jusqu\'où le bas du dos reste neutre.', 'Reviens en tirant avec les abdos. Augmente l\'amplitude au fil des semaines.'],
    ['Bas du dos qui se creuse', 'Aller trop loin trop tôt', 'Revenir en poussant les fesses d\'abord'], 'Redefining Strength', 'How to do AB WHEEL Rollouts the Right Way (3 Tips!)', 'nCh8VfWY5_g'),
  mk('cable-woodchop', 'Bûcheron à la poulie', 'musculation', 'poulie', 'Poulie haute, poignée simple',
    [M.Obliques], [M.Abs, M.FrontDelts],
    ['De profil à la poulie réglée en haut, poignée à deux mains, pieds largeur d\'épaules.', 'Bras presque tendus, tire en diagonale vers la hanche opposée en tournant le buste.', 'Garde le dos droit, les hanches suivent un peu.', 'Reviens lentement, puis change de côté.'],
    ['Tirer avec les bras', 'Charge trop lourde qui fait pencher', 'Revenir sans contrôle'], LL, 'How To Do A STANDING CABLE WOODCHOPPER | Exercise Demonstration Video and Guide', 'he4IhLc1d5k'),
];

/** Ids des exercices d'abdos faisables sans matériel. */
export const CORE_NO_GEAR_IDS = CORE_BODYWEIGHT.map((e) => e.id);
export const CORE_EXERCISES: ExerciseSource[] = [...CORE_BODYWEIGHT, ...CORE_EQUIPPED];
