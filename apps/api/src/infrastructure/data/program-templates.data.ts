import { linkedToNext as ss, ProgramExercise, ProgramTemplate } from '../../domain/program';

const ex = (exerciseId: string, sets: number, reps: string, restSeconds = 90, rir?: number, note?: string): ProgramExercise => ({
  exerciseId, sets, reps, restSeconds, rir, note,
});
/** Étirement tenu, avec 15 s pour changer de position. */
const hold = (exerciseId: string, sets: number, reps = '30 s'): ProgramExercise => ex(exerciseId, sets, reps, 15);
/** Exercice d'un seul côté : une série par côté en alternant, donc deux fois plus de séries. */
const eachSide = (exerciseId: string, setsPerSide = 1, reps = '30 s'): ProgramExercise => ex(exerciseId, setsPerSide * 2, reps, 10);
/** Conseil commun aux programmes d'étirements, qui expliquent les séries par deux. */
const EACH_SIDE_TIP = 'Étirements d\'un seul côté : une série par côté, en alternant (les séries vont par deux).';
/** Conseils communs aux programmes d'abdos. */
const CORE_SIDE_TIP = 'Exercices d\'un seul côté : une série par côté, en alternant (les séries vont par deux).';
const CORE_HOLD_TIP = 'Positions tenues : ajoute 5 s quand la fourchette devient facile.';

/** Catalogue de programmes par objectif. Chaque programme est copiable puis modifiable. */
export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  {
    id: 'tpl-debutant-salle', name: 'Débuter en salle', goal: 'remise en forme', level: 'débutant', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 6,
    summary: 'Full body sur machines guidées, 3 fois par semaine. Idéal pour apprendre les mouvements sans risque.',
    tips: ['Garde 2-3 reps en réserve.', 'Ajoute de la charge quand tu fais le haut de la fourchette partout.'],
    workouts: [
      { id: 'a', name: 'Full body A', exercises: [
        ex('leg-press', 3, '10-12', 120, 3), ex('machine-chest-press', 3, '10-12', 90, 3), ex('lat-pulldown', 3, '10-12', 90, 3),
        ex('seated-leg-curl', 2, '12-15', 60, 3), ex('plank', 2, '30 s', 60) ] },
      { id: 'b', name: 'Full body B', exercises: [
        ex('goblet-squat', 3, '10-12', 120, 3), ex('machine-shoulder-press', 3, '10-12', 90, 3), ex('seated-cable-row', 3, '10-12', 90, 3),
        ex('leg-extension', 2, '12-15', 60, 3), ex('cable-crunch', 2, '12-15', 60, 2) ] },
    ],
  },
  {
    id: 'tpl-masse-haut-bas', name: 'Prise de muscle — Haut / Bas', goal: 'prise de muscle', level: 'intermédiaire', location: 'salle',
    sessionsPerWeek: 4, durationWeeks: 10,
    summary: '4 séances : haut du corps, bas du corps, repos, haut, bas. 10 à 14 séries par muscle et par semaine.',
    tips: ['Fourchette 8-12 reps, RIR 1-2.', 'Semaine de décharge toutes les 6-8 semaines.'],
    workouts: [
      { id: 'u1', name: 'Haut 1', exercises: [
        ex('barbell-bench-press', 3, '6-10', 150, 2), ex('lat-pulldown', 3, '8-12', 120, 2), ex('machine-shoulder-press', 3, '8-12', 90, 2),
        ex('machine-row', 3, '10-12', 90, 2), ex('cable-lateral-raise', 3, '12-15', 60, 1), ex('triceps-pushdown', 2, '10-12', 60, 1) ] },
      { id: 'l1', name: 'Bas 1', exercises: [
        ex('hack-squat', 3, '8-10', 150, 2), ex('romanian-deadlift', 3, '8-10', 150, 2), ex('leg-extension', 3, '10-15', 90, 1),
        ex('seated-leg-curl', 3, '10-12', 90, 1), ex('standing-calf-raise', 3, '10-15', 60, 1) ] },
      { id: 'u2', name: 'Haut 2', exercises: [
        ex('incline-dumbbell-press', 3, '8-12', 120, 2), ex('seated-cable-row', 3, '8-12', 120, 2), ex('pec-deck', 3, '12-15', 60, 1),
        ex('face-pull', 3, '12-15', 60, 1), ex('incline-dumbbell-curl', 3, '10-12', 60, 1), ex('overhead-cable-extension', 2, '10-12', 60, 1) ] },
      { id: 'l2', name: 'Bas 2', exercises: [
        ex('leg-press', 4, '10-12', 150, 2), ex('bulgarian-split-squat', 3, '8-12', 90, 2), ex('hip-thrust-machine', 3, '8-12', 120, 2),
        ex('seated-leg-curl', 3, '10-12', 90, 1), ex('cable-crunch', 3, '10-15', 60, 1) ] },
    ],
  },
  {
    id: 'tpl-ppl', name: 'Prise de muscle — Push / Pull / Legs', goal: 'prise de muscle', level: 'intermédiaire', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 12,
    summary: 'Poussée, tirage, jambes. À faire 3 fois par semaine, ou 6 fois quand tu récupères bien.',
    tips: ['Les gros mouvements en premier, l\'isolation à la fin.', 'Note tes charges à chaque séance.'],
    workouts: [
      { id: 'push', name: 'Push', exercises: [
        ex('barbell-bench-press', 4, '6-10', 150, 1), ex('incline-dumbbell-press', 3, '8-12', 120, 1), ex('machine-shoulder-press', 3, '8-12', 90, 1),
        ex('cable-lateral-raise', 4, '12-20', 60, 0), ex('triceps-pushdown', 3, '10-15', 60, 0) ] },
      { id: 'pull', name: 'Pull', exercises: [
        ex('pull-up', 3, '5-10', 150, 1, 'Assisté si besoin'), ex('machine-row', 4, '8-12', 120, 1), ex('lat-pulldown', 3, '10-12', 90, 1),
        ex('face-pull', 3, '12-15', 60, 0), ex('incline-dumbbell-curl', 3, '8-12', 60, 1) ] },
      { id: 'legs', name: 'Legs', exercises: [
        ex('back-squat', 4, '6-10', 180, 1), ex('romanian-deadlift', 3, '8-10', 150, 1), ex('leg-press', 3, '10-15', 120, 1),
        ex('seated-leg-curl', 3, '10-12', 90, 0), ex('standing-calf-raise', 4, '10-15', 60, 0) ] },
    ],
  },
  {
    id: 'tpl-force-5x5', name: 'Force — 5 × 5', goal: 'force', level: 'intermédiaire', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Deux séances en alternance autour des mouvements de base à la barre. Charges lourdes, peu de répétitions.',
    tips: ['Ajoute 2,5 kg (haut) ou 5 kg (bas) à chaque séance réussie.', 'Si tu échoues 3 fois, baisse de 10 % et repars.'],
    workouts: [
      { id: 'a', name: 'Séance A', exercises: [
        ex('back-squat', 5, '5', 180), ex('barbell-bench-press', 5, '5', 180), ex('machine-row', 5, '5', 150) ] },
      { id: 'b', name: 'Séance B', exercises: [
        ex('back-squat', 5, '5', 180), ex('push-press', 5, '5', 180), ex('barbell-deadlift', 1, '5', 240, undefined, 'Une seule série lourde') ] },
    ],
  },
  {
    id: 'tpl-perte-poids', name: 'Perte de poids — circuits + cardio', goal: 'perte de poids', level: 'débutant', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Circuits full body avec peu de repos pour garder le muscle, puis cardio en zone 2.',
    tips: ['Enchaîne les exercices du circuit, repos seulement à la fin du tour.', 'Le déficit calorique fait l\'essentiel du travail.'],
    workouts: [
      { id: 'c1', name: 'Circuit 1 + cardio', exercises: [
        ex('goblet-squat', 3, '12', 30), ex('push-up', 3, '8-12', 30), ex('seated-cable-row', 3, '12', 30),
        ex('kettlebell-swing', 3, '15', 30), ex('plank', 3, '30 s', 90, undefined, 'Repos 90 s à la fin du tour'), ex('incline-walk', 1, '20 min', 0) ] },
      { id: 'c2', name: 'Circuit 2 + cardio', exercises: [
        ex('leg-press', 3, '12', 30), ex('machine-chest-press', 3, '12', 30), ex('lat-pulldown', 3, '12', 30),
        ex('walking-lunge', 3, '10 / jambe', 30), ex('mountain-climber', 3, '30 s', 90), ex('rowing-machine', 1, '15 min', 0) ] },
    ],
  },
  {
    id: 'tpl-crossfit-debutant', name: 'CrossFit — découverte', goal: 'crossfit', level: 'débutant', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 6,
    summary: 'Une partie technique/force, puis un WOD court et intense. Adapte les charges et les mouvements (scaling).',
    tips: ['La technique avant l\'intensité.', 'Remplace les tractions par des tirages ou des tractions assistées si besoin.'],
    workouts: [
      { id: 'w1', name: 'WOD 1 — Squat + AMRAP', exercises: [
        ex('back-squat', 5, '5', 120, 2, 'Partie force'),
        ex('air-squat', 1, '15', 0, undefined, 'AMRAP 12 min : 15 air squats, 10 pompes, 5 tractions'),
        ex('push-up', 1, '10', 0), ex('pull-up', 1, '5', 0) ] },
      { id: 'w2', name: 'WOD 2 — Swing & burpees', exercises: [
        ex('barbell-deadlift', 5, '3', 150, 2, 'Partie force'),
        ex('kettlebell-swing', 5, '15', 0, undefined, '5 tours pour le temps'), ex('burpee', 5, '10', 0), ex('jump-rope', 5, '50', 60) ] },
      { id: 'w3', name: 'WOD 3 — Thrusters', exercises: [
        ex('push-press', 5, '5', 120, 2, 'Partie force'),
        ex('thruster', 1, '21-15-9', 0, undefined, 'Alterne thrusters et wall balls en 21-15-9'), ex('wall-ball', 1, '21-15-9', 0),
        ex('sit-up', 3, '20', 60) ] },
    ],
  },
  {
    id: 'tpl-maison', name: 'À la maison sans matériel', goal: 'remise en forme', level: 'débutant', location: 'maison',
    sessionsPerWeek: 3, durationWeeks: 6,
    summary: 'Trois séances de 25-30 min au poids du corps, en supersets : on enchaîne les exercices, on récupère à la fin du tour. Rien à acheter.',
    tips: [
      'Pompes sur les genoux pour commencer.',
      'Dans un superset, passe d\'un exercice à l\'autre sans pause : le repos vient à la fin du tour.',
      'Ajoute un tour quand tout devient facile.',
    ],
    workouts: [
      { id: 'h1', name: 'Bas du corps & gainage', exercises: [
        ss(ex('air-squat', 4, '15-20', 0)), ex('glute-bridge', 4, '15', 75),
        ss(ex('walking-lunge', 3, '10 / jambe', 0)), ex('single-leg-calf-raise', 3, '12-15 / jambe', 60),
        ss(ex('plank', 3, '30-45 s', 0)), ex('mountain-climber', 3, '30 s', 45) ] },
      { id: 'h2', name: 'Haut du corps', exercises: [
        ss(ex('push-up', 4, '8-15', 0)), ex('prone-ytw', 4, '10', 75),
        ss(ex('pike-push-up', 3, '6-10', 0)), ex('superman', 3, '12', 60),
        ss(ex('chair-dip', 3, '8-12', 0)), ex('sit-up', 3, '15', 45) ] },
      { id: 'h3', name: 'Cardio full body', exercises: [
        ss(ex('burpee', 5, '10', 0)), ss(ex('air-squat', 5, '20', 0)), ex('mountain-climber', 5, '30 s', 60),
        ss(ex('shadow-jump-rope', 3, '1 min', 0)), ex('plank', 3, '30 s', 45) ] },
    ],
  },
  {
    id: 'tpl-course-5k', name: 'Course — de 0 à 5 km', goal: 'course', level: 'débutant', location: 'extérieur',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Alternance marche/course qui devient de la course continue. Objectif : 30 min sans s\'arrêter.',
    tips: ['Semaine 1 : 8 × (1 min course / 1 min 30 marche).', 'Augmente la course de 30 s par semaine, toujours à allure facile.'],
    workouts: [
      { id: 'r1', name: 'Course / marche', exercises: [ ex('easy-run', 1, '25-30 min', 0, undefined, 'Alterne course facile et marche') ] },
      { id: 'r2', name: 'Footing + renforcement', exercises: [
        ex('easy-run', 1, '20-25 min', 0), ex('air-squat', 2, '15', 45), ex('walking-lunge', 2, '10 / jambe', 45), ex('plank', 2, '30 s', 45) ] },
      { id: 'r3', name: 'Sortie un peu plus longue', exercises: [ ex('long-run', 1, '30-40 min', 0, undefined, 'Marche autorisée') ] },
    ],
  },
  {
    id: 'tpl-course-10k', name: 'Course — préparer un 10 km', goal: 'course', level: 'intermédiaire', location: 'extérieur',
    sessionsPerWeek: 4, durationWeeks: 10,
    summary: 'Footing, fractionné, tempo et sortie longue. Pour courir 10 km plus vite.',
    tips: ['80 % du volume en allure facile.', 'Une seule séance intense par semaine au début.'],
    workouts: [
      { id: 'easy', name: 'Footing', exercises: [ ex('easy-run', 1, '40 min', 0) ] },
      { id: 'vma', name: 'Fractionné', exercises: [ ex('run-intervals', 1, '12-20 × 30/30', 0) ] },
      { id: 'tempo', name: 'Tempo', exercises: [ ex('tempo-run', 1, '2 × 10 min', 0) ] },
      { id: 'long', name: 'Sortie longue', exercises: [ ex('long-run', 1, '60-75 min', 0) ] },
    ],
  },
  {
    id: 'tpl-velo', name: 'Vélo — endurance et puissance', goal: 'vélo', level: 'débutant', location: 'extérieur',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Une sortie longue, une séance de seuil sur home trainer et une séance de côtes.',
    tips: ['Allonge la sortie longue de 15 min par semaine.', 'Mange et bois dès que tu dépasses 1 h 30.'],
    workouts: [
      { id: 'long', name: 'Sortie endurance', exercises: [ ex('road-ride-endurance', 1, '1 h 30 - 3 h', 0) ] },
      { id: 'ss', name: 'Home trainer sweet spot', exercises: [ ex('bike-sweet-spot', 1, '3 × 10 min', 0) ] },
      { id: 'hills', name: 'Côtes', exercises: [ ex('bike-hill-climb', 1, '5-8 montées', 0) ] },
    ],
  },
  {
    id: 'tpl-hybride', name: 'Hybride — muscu + course', goal: 'remise en forme', level: 'intermédiaire', location: 'salle',
    sessionsPerWeek: 4, durationWeeks: 10,
    summary: 'Deux séances de musculation full body et deux séances de course. Pour être fort et endurant.',
    tips: ['Évite le fractionné la veille d\'une séance jambes.', 'Muscu et course le même jour : muscu d\'abord.'],
    workouts: [
      { id: 'fa', name: 'Muscu full body A', exercises: [
        ex('back-squat', 3, '6-8', 150, 2), ex('barbell-bench-press', 3, '6-8', 150, 2), ex('pull-up', 3, '6-10', 120, 2), ex('plank', 3, '45 s', 45) ] },
      { id: 'ra', name: 'Footing', exercises: [ ex('easy-run', 1, '35-45 min', 0) ] },
      { id: 'fb', name: 'Muscu full body B', exercises: [
        ex('barbell-deadlift', 3, '5', 180, 2), ex('push-press', 3, '6-8', 120, 2), ex('machine-row', 3, '8-10', 90, 2), ex('walking-lunge', 3, '10 / jambe', 60) ] },
      { id: 'rb', name: 'Fractionné', exercises: [ ex('run-intervals', 1, '10-15 × 30/30', 0) ] },
    ],
  },
  {
    id: 'tpl-etirements-recup', name: 'Étirements — récupération après la séance', goal: 'souplesse', level: 'débutant', location: 'salle',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Moins de dix minutes d\'étirements à faire juste après ta séance de musculation : une routine pour le haut du corps, une pour le bas.',
    tips: [
      'Étire-toi après la séance, pas avant : avant, un échauffement qui bouge (cardio léger, séries légères) prépare mieux.',
      'Tiens chaque position 20 à 30 s, sans à-coups : tension nette mais jamais de douleur.',
      'Respire lentement, l\'amplitude vient toute seule à l\'expiration.',
      EACH_SIDE_TIP,
    ],
    workouts: [
      { id: 'up', name: 'Après le haut du corps', exercises: [
        eachSide('stretch-chest-wall'), eachSide('stretch-cross-body-shoulder'), eachSide('stretch-overhead-triceps'),
        hold('stretch-child-pose', 2), eachSide('stretch-wrist-flexors') ] },
      { id: 'low', name: 'Après le bas du corps', exercises: [
        eachSide('stretch-standing-quad'), eachSide('stretch-hip-flexor'), eachSide('stretch-seated-hamstring'),
        eachSide('stretch-figure-four'), eachSide('stretch-calf-wall') ] },
    ],
  },
  {
    id: 'tpl-souplesse', name: 'Souplesse — corps entier', goal: 'souplesse', level: 'débutant', location: 'maison',
    sessionsPerWeek: 3, durationWeeks: 8,
    summary: 'Deux séances d\'environ 15 min en alternance, hanches et jambes puis dos et épaules, pour gagner de l\'amplitude pas à pas.',
    tips: [
      'La régularité compte plus que l\'intensité : 3 courtes séances par semaine valent mieux qu\'une longue.',
      'Commence par 5 min de marche ou de mobilité pour être chaud.',
      'Quand une position devient facile, tiens 45 s au lieu de 30 s.',
      EACH_SIDE_TIP,
    ],
    workouts: [
      { id: 'hips', name: 'Hanches & jambes', exercises: [
        hold('deep-squat-hold', 2), hold('stretch-butterfly', 2), eachSide('stretch-hip-flexor', 2),
        eachSide('stretch-seated-hamstring', 2), eachSide('stretch-figure-four'), hold('downward-dog', 2) ] },
      { id: 'back', name: 'Dos & épaules', exercises: [
        ex('cat-cow', 2, '10', 15), eachSide('thread-the-needle', 2, '6'), hold('stretch-child-pose', 2),
        hold('stretch-cobra', 2), eachSide('stretch-side-bend'), eachSide('stretch-chest-wall', 2), eachSide('stretch-cross-body-shoulder'),
        eachSide('stretch-supine-twist') ] },
    ],
  },
  {
    id: 'tpl-mobilite-dos', name: 'Mobilité — dos et hanches au quotidien', goal: 'souplesse', level: 'débutant', location: 'maison',
    sessionsPerWeek: 5, durationWeeks: 4,
    summary: 'Une routine de 10 min pour les journées assises : dos, hanches et poitrine qui se raidissent devant l\'écran.',
    tips: [
      'Le matin ou en fin de journée, tous les jours si tu veux : c\'est doux.',
      'Bouge lentement et respire : on cherche du mouvement, pas une performance.',
      'Une douleur qui irradie ou qui dure demande l\'avis d\'un professionnel de santé.',
      EACH_SIDE_TIP,
    ],
    workouts: [
      { id: 'daily', name: 'Routine 10 min', exercises: [
        ex('cat-cow', 1, '10', 10), eachSide('thread-the-needle', 1, '6'), eachSide('stretch-hip-flexor'),
        eachSide('stretch-figure-four'), eachSide('stretch-supine-twist'), hold('stretch-child-pose', 1),
        hold('stretch-cobra', 1), eachSide('stretch-chest-wall') ] },
    ],
  },
  {
    id: 'tpl-abdos-maison', name: 'Abdos & gainage — niveau 1', goal: 'abdos', level: 'débutant', location: 'maison',
    sessionsPerWeek: 3, durationWeeks: 6,
    summary: 'Deux séances d\'environ 15 min en alternance, au sol et aux élastiques : grand droit, obliques, gainage et anti-rotation. À ajouter à ton programme principal.',
    tips: [
      'Abdos 2 à 3 fois par semaine, jamais deux jours de suite : comme tout muscle, ils progressent en récupérant.',
      'Qualité avant quantité : bas du dos plaqué, mouvement lent, expire en contractant.',
      'Une rep de plus par série à chaque séance ; en haut de la fourchette partout, prends un élastique plus dur ou passe au niveau 2.',
      CORE_HOLD_TIP, CORE_SIDE_TIP,
      'Des abdos visibles dépendent surtout du taux de graisse : ce programme les renforce, l\'alimentation les révèle.',
    ],
    workouts: [
      { id: 'a', name: 'Grand droit & gainage', exercises: [
        ss(ex('dead-bug', 3, '8-12', 0)), ex('reverse-crunch', 3, '10-15', 60), eachSide('side-plank', 2, '20-30 s'),
        ss(ex('band-kneeling-crunch', 3, '12-15', 0)), ex('plank', 3, '30-45 s', 60) ] },
      { id: 'b', name: 'Obliques & anti-rotation', exercises: [
        eachSide('band-pallof-press', 3, '10-12'), eachSide('band-woodchop', 3, '10-12'),
        ss(ex('bird-dog', 3, '8-12', 0)), ex('bicycle-crunch', 3, '12-20', 60) ] },
    ],
  },
  {
    id: 'tpl-abdos-maison-2', name: 'Abdos & gainage — niveau 2', goal: 'abdos', level: 'intermédiaire', location: 'maison',
    sessionsPerWeek: 3, durationWeeks: 6,
    summary: 'La suite du niveau 1 : variantes plus dures, élastique sur le dead bug, positions creuses et relevés de jambes. Deux séances de 15 à 20 min.',
    tips: [
      'Passe ici quand tu fais le haut des fourchettes du niveau 1 sur toutes les séries.',
      'Hollow body et relevés de jambes : si le bas du dos décolle, plie les genoux ou réduis l\'amplitude.',
      'Élastiques : quand la fourchette est remplie, passe à l\'élastique plus dur.',
      CORE_HOLD_TIP, CORE_SIDE_TIP,
    ],
    workouts: [
      { id: 'a', name: 'Anti-extension & grand droit', exercises: [
        ss(ex('band-dead-bug', 3, '8-12', 0)), ex('lying-leg-raise', 3, '8-12', 60),
        ss(ex('hollow-hold', 3, '20-40 s', 0)), ex('band-kneeling-crunch', 3, '12-15', 60), eachSide('side-plank', 2, '30-45 s') ] },
      { id: 'b', name: 'Obliques & stabilité', exercises: [
        eachSide('band-woodchop', 3, '8-12'), eachSide('band-pallof-press', 3, '10-12'),
        ss(ex('plank-shoulder-tap', 3, '16-24', 0)), ss(ex('reverse-crunch', 3, '12-15', 0)), ex('bicycle-crunch', 3, '16-24', 75) ] },
    ],
  },
  {
    id: 'tpl-abdos-salle', name: 'Abdos en salle — chargés', goal: 'abdos', level: 'intermédiaire', location: 'salle',
    sessionsPerWeek: 2, durationWeeks: 8,
    summary: 'Deux blocs d\'environ 15 min à faire en fin de séance de musculation : crunch à la poulie, relevés de genoux, roue abdominale et bûcheron, avec de la charge qui monte.',
    tips: [
      'À la fin de ta séance de muscu, pas au début : des abdos fatigués gainent moins bien sur les gros mouvements.',
      'Crunch à la poulie : une charge qui permet 10-15 reps propres, un palier de plus quand tu fais 15 partout.',
      'Roue abdominale : gagne de l\'amplitude avant de chercher des reps.',
      CORE_SIDE_TIP,
    ],
    workouts: [
      { id: 'a', name: 'Grand droit & anti-extension', exercises: [
        ss(ex('cable-crunch', 3, '10-15', 0, 2)), ex('hanging-knee-raise', 3, '8-15', 75), ex('ab-wheel-rollout', 3, '6-10', 90) ] },
      { id: 'b', name: 'Rotation & gainage', exercises: [
        eachSide('cable-woodchop', 3, '10-12'), ss(ex('reverse-crunch', 3, '12-15', 0)), ex('plank-shoulder-tap', 3, '16-24', 60),
        eachSide('side-plank', 2, '30-45 s') ] },
    ],
  },
];
