export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high';
export type NutritionGoal = 'bulk' | 'maintain' | 'cut';

export interface NutritionProfile {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activity: ActivityLevel;
  goal: NutritionGoal;
}

export interface NutritionTargets {
  bmr: number;
  maintenanceKcal: number;
  targetKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  /** Prise de poids hebdo visée (kg), fourchette basse/haute. */
  weeklyGainKg: [number, number];
}

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

const GOAL_DELTA: Record<NutritionGoal, number> = { bulk: 350, maintain: 0, cut: -400 };

/** Mifflin-St Jeor. */
export function basalMetabolicRate(p: Pick<NutritionProfile, 'weightKg' | 'heightCm' | 'age' | 'sex'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return Math.round(p.sex === 'male' ? base + 5 : base - 161);
}

export function computeTargets(p: NutritionProfile): NutritionTargets {
  const bmr = basalMetabolicRate(p);
  const maintenanceKcal = Math.round(bmr * ACTIVITY_FACTOR[p.activity]);
  const targetKcal = maintenanceKcal + GOAL_DELTA[p.goal];
  const proteinG = Math.round(p.weightKg * (p.goal === 'cut' ? 2.2 : 2.0));
  const fatG = Math.round(p.weightKg * 0.9);
  const carbsG = Math.max(0, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const weeklyGainKg: [number, number] =
    p.goal === 'bulk' ? [round2(p.weightKg * 0.0025), round2(p.weightKg * 0.005)] : [0, 0];
  return { bmr, maintenanceKcal, targetKcal, proteinG, fatG, carbsG, weeklyGainKg };
}

/**
 * Ajustement après 2 semaines : compare la variation de la moyenne hebdo du poids à la cible.
 * Retourne le delta de kcal à appliquer.
 */
export function calorieAdjustment(weeklyChangeKg: number, target: [number, number]): number {
  if (weeklyChangeKg < target[0]) return 150;
  if (weeklyChangeKg > target[1] * 1.5) return -150;
  return 0;
}
