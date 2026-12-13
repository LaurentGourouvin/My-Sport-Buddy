export interface AdviceSection {
  id: string;
  title: string;
  items: string[];
}

export const NUTRITION_DISCLAIMER =
  'Conseils généraux de prise de masse, pas un avis médical. En cas de problème de santé, consulte un médecin ou un diététicien.';

export const NUTRITION_ADVICE: AdviceSection[] = [
  {
    id: 'principes',
    title: 'Les principes',
    items: [
      'Mange un peu plus que ta dépense : maintenance + 300 à 400 kcal par jour.',
      'Vise +0,25 à +0,5 % de ton poids par semaine (environ 0,2 à 0,35 kg pour toi).',
      'Pèse-toi le matin à jeun, après les toilettes, 3 à 7 fois par semaine. Seule la moyenne de la semaine compte.',
      'Si la moyenne ne bouge pas pendant 2 semaines, ajoute 150 kcal (≈ une poignée d\'amandes ou un bol de riz).',
    ],
  },
  {
    id: 'proteines',
    title: 'Protéines',
    items: [
      '1,6 à 2,2 g par kg de poids par jour, soit environ 120 à 160 g pour toi.',
      'Répartis en 3 à 5 prises de 30 à 40 g.',
      'Sources : poulet, dinde, œufs, skyr / fromage blanc, thon, saumon, bœuf maigre, lentilles, pois chiches, tofu.',
      'La whey est simplement un aliment pratique (≈ 25 g de protéines par dose), utile au petit-déjeuner ou en collation.',
    ],
  },
  {
    id: 'glucides-lipides',
    title: 'Glucides et lipides',
    items: [
      'Les glucides alimentent tes séances : riz, pâtes, pommes de terre, flocons d\'avoine, pain complet, fruits.',
      'Lipides : environ 0,8 à 1 g/kg (huile d\'olive, oléagineux, avocat, poissons gras).',
      'Si tu as du mal à manger assez : aliments denses (beurre de cacahuète, fruits secs, huile ajoutée, smoothies).',
    ],
  },
  {
    id: 'complements',
    title: 'Compléments',
    items: [
      'Créatine monohydrate 3 à 5 g par jour, tous les jours, à n\'importe quel moment : le complément le plus étudié pour la force et le muscle.',
      'Whey : facultative, pratique.',
      'Vitamine D en hiver : à voir avec ton médecin (prise de sang).',
      'Le reste (BCAA, brûleurs, boosters) est inutile pour ton objectif.',
    ],
  },
  {
    id: 'seances',
    title: 'Autour des séances',
    items: [
      'Repas avec protéines + glucides 1 à 3 h avant la séance.',
      'Après la séance : un repas normal avec 30 à 40 g de protéines dans les heures qui suivent suffit.',
      'Bois 30 à 40 ml d\'eau par kg et par jour (≈ 2,5 L), plus pendant l\'entraînement.',
      'Dors 7 à 9 h : c\'est là que le muscle se construit.',
    ],
  },
];

export interface MealExample {
  moment: string;
  example: string;
  proteinG: number;
}

/** Journée type ≈ 2 900 kcal / 150 g de protéines. Les quantités s'ajustent avec les objectifs calculés. */
export const SAMPLE_DAY: MealExample[] = [
  { moment: 'Petit-déjeuner', example: '80 g de flocons d\'avoine, 1 banane, 300 ml de lait, 1 dose de whey', proteinG: 40 },
  { moment: 'Déjeuner', example: '150 g de poulet, 100 g de riz (cru), légumes, 1 c. à soupe d\'huile d\'olive', proteinG: 40 },
  { moment: 'Collation', example: '200 g de skyr, 30 g d\'amandes, 1 fruit', proteinG: 25 },
  { moment: 'Dîner', example: '150 g de saumon ou bœuf 5 %, 300 g de pommes de terre, légumes', proteinG: 35 },
  { moment: 'Avant de dormir (option)', example: '200 g de fromage blanc + miel', proteinG: 15 },
];
