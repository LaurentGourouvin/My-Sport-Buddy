import { RecipeCategory } from '../../domain/recipe';

/**
 * Aliments proposés en raccourci dans la recherche d'ingrédients (codes Ciqual).
 * Choisis pour une prise de masse simple : protéines, féculents, légumes, bons gras.
 */
export const COMMON_CIQUAL_CODES: number[] = [
  32140, // Flocons d'avoine
  19033, // Lait demi-écrémé
  13005, // Banane
  15202, // Beurre de cacahuète
  22000, // Oeuf cru
  22010, // Oeuf dur
  36017, // Poulet, filet cru
  36304, // Dinde, escalope crue
  6250, // Boeuf, steak haché 5 % cru
  26039, // Thon au naturel
  26036, // Saumon cru
  26043, // Cabillaud cru
  28900, // Jambon cuit supérieur
  19644, // Fromage blanc 0 %
  19860, // Yaourt à la grecque
  19593, // Yaourt nature
  12118, // Emmental râpé
  9100, // Riz blanc cru
  9810, // Pâtes sèches crues
  9340, // Quinoa cru
  4008, // Pomme de terre crue
  4101, // Patate douce crue
  20585, // Lentille verte sèche
  20532, // Pois chiche égoutté
  7110, // Pain complet
  20057, // Brocoli cru
  20061, // Haricot vert cru
  20020, // Courgette crue
  20385, // Tomate crue
  20059, // Épinard cru
  13039, // Pomme
  13028, // Myrtille
  15000, // Amande
  15005, // Noix
  17270, // Huile d'olive
  31008, // Miel
  20904, // Tofu nature
];

export interface RecipeIdea {
  id: string;
  name: string;
  category: RecipeCategory;
  servings: number;
  prepMinutes: number;
  instructions: string;
  /** Quantités en grammes, ingrédients identifiés par leur code Ciqual. */
  items: { ciqualCode: number; grams: number }[];
}

/** Idées de départ : l'utilisateur les copie dans ses recettes puis les adapte. */
export const RECIPE_IDEAS: RecipeIdea[] = [
  {
    id: 'porridge-banane-cacahuete',
    name: 'Porridge banane & cacahuète',
    category: 'petit-dejeuner',
    servings: 1,
    prepMinutes: 8,
    instructions:
      "Chauffe le lait avec les flocons à feu moyen 4-5 min en remuant.\nHors du feu, ajoute la banane en rondelles et le beurre de cacahuète.",
    items: [
      { ciqualCode: 32140, grams: 80 },
      { ciqualCode: 19033, grams: 250 },
      { ciqualCode: 13005, grams: 120 },
      { ciqualCode: 15202, grams: 20 },
    ],
  },
  {
    id: 'shake-maison-masse',
    name: 'Shake maison prise de masse',
    category: 'shaker',
    servings: 1,
    prepMinutes: 5,
    instructions: "Mixe tout 30 secondes. Ajoute un peu d'eau ou de lait si c'est trop épais.",
    items: [
      { ciqualCode: 19033, grams: 350 },
      { ciqualCode: 32140, grams: 50 },
      { ciqualCode: 13005, grams: 120 },
      { ciqualCode: 15202, grams: 20 },
      { ciqualCode: 19644, grams: 150 },
    ],
  },
  {
    id: 'bowl-poulet-riz-brocoli',
    name: 'Bowl poulet, riz, brocoli',
    category: 'repas',
    servings: 2,
    prepMinutes: 25,
    instructions:
      "Cuis le riz.\nCoupe le poulet en dés et saisis-le 6-8 min dans l'huile d'olive.\nCuis le brocoli 6 min à la vapeur.\nRépartis en 2 boîtes : un repas maintenant, un pour demain.",
    items: [
      { ciqualCode: 9100, grams: 160 },
      { ciqualCode: 36017, grams: 300 },
      { ciqualCode: 20057, grams: 300 },
      { ciqualCode: 17270, grams: 15 },
    ],
  },
  {
    id: 'omelette-jambon-fromage',
    name: 'Omelette jambon-fromage & pain complet',
    category: 'repas',
    servings: 1,
    prepMinutes: 10,
    instructions: 'Bats les oeufs, ajoute le jambon en lanières et le fromage.\nCuis 3-4 min à la poêle. Sers avec le pain.',
    items: [
      { ciqualCode: 22000, grams: 150 },
      { ciqualCode: 28900, grams: 50 },
      { ciqualCode: 12118, grams: 20 },
      { ciqualCode: 7110, grams: 80 },
    ],
  },
  {
    id: 'pates-bolognaise',
    name: 'Pâtes bolognaise maison',
    category: 'repas',
    servings: 3,
    prepMinutes: 30,
    instructions:
      "Fais revenir l'oignon émincé dans l'huile, puis la viande hachée.\nAjoute le coulis de tomate, laisse mijoter 15 min.\nCuis les pâtes, mélange, parsème de parmesan.",
    items: [
      { ciqualCode: 9810, grams: 300 },
      { ciqualCode: 6250, grams: 400 },
      { ciqualCode: 20260, grams: 400 },
      { ciqualCode: 20034, grams: 100 },
      { ciqualCode: 17270, grams: 10 },
      { ciqualCode: 12120, grams: 30 },
    ],
  },
  {
    id: 'saumon-patate-douce',
    name: 'Saumon, patate douce & haricots verts',
    category: 'repas',
    servings: 1,
    prepMinutes: 30,
    instructions:
      'Cuis la patate douce en cubes 25 min au four à 200 °C.\nAjoute le saumon les 12 dernières minutes.\nCuis les haricots verts 8 min à la vapeur.',
    items: [
      { ciqualCode: 26036, grams: 150 },
      { ciqualCode: 4101, grams: 250 },
      { ciqualCode: 20061, grams: 150 },
    ],
  },
  {
    id: 'fromage-blanc-myrtilles',
    name: 'Fromage blanc, myrtilles & amandes',
    category: 'collation',
    servings: 1,
    prepMinutes: 2,
    instructions: 'Mélange le fromage blanc et le miel, ajoute les myrtilles et les amandes concassées.',
    items: [
      { ciqualCode: 19644, grams: 250 },
      { ciqualCode: 13028, grams: 100 },
      { ciqualCode: 31008, grams: 15 },
      { ciqualCode: 15000, grams: 20 },
    ],
  },
];
