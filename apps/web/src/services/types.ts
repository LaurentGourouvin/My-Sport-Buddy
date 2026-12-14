// Miroir des types du domaine de l'API (apps/api/src/domain).
export interface AuthUser { email: string; name: string; picture?: string }

export interface ExerciseVideo { channel: string; title: string; searchUrl: string; youtubeId?: string }
/** Matériel nécessaire : rien, un élastique, ou du matériel (salle, barre, corde…). */
export type Gear = 'none' | 'band' | 'equipment';
export interface Exercise {
  id: string; name: string; category: string; discipline: string; equipment: string;
  primaryMuscles: string[]; secondaryMuscles: string[];
  instructions: string[]; commonMistakes: string[]; video: ExerciseVideo;
  gear: Gear;
  /** Exercices équivalents (mêmes muscles), les plus proches d'abord. */
  alternatives: string[];
}

export interface ProgramExercise {
  exerciseId: string; sets: number; reps: string; restSeconds: number; rir?: number; note?: string;
  /** Superset : enchaîné sans repos avec l'exercice suivant. */
  supersetNext?: boolean;
}
export interface Workout { id: string; name: string; exercises: ProgramExercise[] }
export interface Phase {
  /** planId : plan intégré de la phase (`base` en salle, `base-elastiques` aux élastiques). */
  id: string; planId: string; name: string; goal: string; startMonth: number; endMonth: number;
  sessionsPerWeek: number; summary: string; progression: string; workouts: Workout[];
}

export interface UserProfile {
  email: string; heightCm: number | null; birthYear: number | null; sex: 'male' | 'female';
  programStartDate: string; targetWeightKg: number; trainingDays: number[];
  /** Départ propre à un plan 12 mois quand on a changé de phase avant la date (plan → YYYY-MM-DD). */
  planStartDates: Record<string, string>;
  /** Programmes suivis (3 au plus) : `base` / `base-elastiques` (plan 12 mois en salle / aux élastiques) ou id d'un programme perso ; le principal en premier. */
  programIds: string[];
  /** Jour ("0" = lundi) → programmes (rotation) ou séances fixes `programId/workoutId` ; absent = le programme principal. */
  weekPlan: Record<string, string[]>;
  /** Date → programmes ou séances, ou ["rest"]. */
  dayPlan: Record<string, string[]>;
  /** Prénom choisi à l'accueil ; null = celui du compte Google. */
  firstName: string | null;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  /** null = l'accueil s'affiche ; tourDoneAt null = la visite guidée se lance. */
  onboardedAt: string | null;
  tourDoneAt: string | null;
  /** Heure du rappel (HH:MM) ; null = rappels coupés. */
  reminderTime: string | null;
  /** Fuseau IANA, pour l'heure du rappel. */
  timeZone: string;
  /** Palier de charge choisi par exercice (kg) ; absent = celui du matériel. */
  loadIncrements: Record<string, number>;
  /** Charges notées à l'avance : séance (`programId/workoutId`) → exercice → kg par série. */
  plannedLoads: Record<string, Record<string, (number | null)[]>>;
  /** Reps notées à l'avance, même forme. */
  plannedReps: Record<string, Record<string, (number | null)[]>>;
}
export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'high'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export const NUTRITION_GOALS = ['bulk', 'maintain', 'cut'] as const;
export type NutritionGoal = (typeof NUTRITION_GOALS)[number];
export interface WeightEntry { id?: string; date: string; weightKg: number }
export interface WeightHistory { entries: WeightEntry[]; weekly: { weekStart: string; avgKg: number }[] }

export interface NutritionTargets {
  bmr: number; maintenanceKcal: number; targetKcal: number;
  proteinG: number; fatG: number; carbsG: number; weeklyGainKg: [number, number];
}
export interface NutritionAdvice {
  disclaimer: string;
  sections: { id: string; title: string; items: string[] }[];
  sampleDay: { moment: string; example: string; proteinG: number }[];
}
export interface SetLog { exerciseId: string; setIndex: number; reps: number; weightKg: number; superset?: number }

export interface CustomProgram {
  id?: string; name: string; description: string; workouts: Workout[];
  durationWeeks?: number | null; startedOn?: string | null;
}
export type NextTime = 'augmenter la charge' | 'plus de reps' | 'garder pareil' | 'alléger';
export interface WorkoutLog {
  id?: string; date: string; workoutId: string; workoutName?: string | null; sets: SetLog[];
  startedAt?: string | null; durationSeconds?: number | null; rating?: number | null; nextTime?: NextTime | null; comment?: string | null;
  encouragementId?: number | null;
}
/** Surcharge progressive : objectif de la prochaine séance pour un exercice (calculé par l'API). */
export type ProgressionAction = 'start' | 'increase' | 'reps' | 'hold' | 'deload';
export interface ExerciseTarget {
  exerciseId: string;
  action: ProgressionAction;
  /** Clé `progression.reason.<id>`. */
  reason: string;
  repRange: [number, number];
  incrementKg: number;
  /** Poids du corps sans lest : progression en reps seulement. */
  bodyweight: boolean;
  /** Élastique : on note sa résistance (kg indiqués dessus) et on change d'élastique pour progresser. */
  band: boolean;
  basedOn: string | null;
  /** weightKg null : charge à trouver (première fois). */
  sets: { weightKg: number | null; reps: number }[];
}
/** Paliers proposés (mêmes valeurs que l'API). */
export const INCREMENT_CHOICES = [0, 1, 1.25, 2, 2.5, 5, 7.5, 10] as const;

export interface WorkoutSummary {
  volumeKg: number; sets: number; reps: number;
  comparisons: { id: string; label: string; count: number }[];
  personalRecords: { exerciseId: string; weightKg: number; previousKg: number | null }[];
}

/** Récap d'une séance : résumé + message d'encouragement (déjà accordé). */
/** Une semaine de l'historique : totaux sur le mois choisi, séances de la page. */
export interface HistoryWeek { weekStart: string; sessions: number; volumeKg: number; durationSeconds: number; logs: WorkoutLog[] }
export interface HistoryPage {
  month: string | null; months: { month: string; sessions: number }[];
  total: number; page: number; pageCount: number; weeks: HistoryWeek[];
}

export interface WorkoutRecap { log: WorkoutLog; summary: WorkoutSummary; encouragement: string | null; reward?: LogReward | null }

// ---------- Motivation (calculée par l'API à partir de l'historique) ----------
export interface LogReward {
  logId: string; xp: number;
  breakdown: { session: number; tonnage: number; records: number; fullWeek: number };
  badges: string[]; level: number; levelUp: boolean;
}
export interface Badge { id: string; earnedOn: string | null; logId: string | null; progress: number; target: number }
export interface Gamification {
  xp: number; level: number; levelXp: number; levelSpan: number;
  streakWeeks: number; bestStreak: number;
  week: { done: number; target: number };
  badges: Badge[];
  challenge: { month: string; sessions: { done: number; target: number }; tonnage: { done: number; target: number } };
}
export interface MonthlyWrapped {
  month: string; sessions: number; volumeKg: number; durationSeconds: number; sets: number; activeDays: number;
  favoriteExercise: { exerciseId: string; sets: number } | null;
  bestSession: { logId: string | null; date: string; name: string | null; volumeKg: number } | null;
  records: { exerciseId: string; weightKg: number; previousKg: number; date: string }[];
  xp: number; badges: string[];
  previous: { sessions: number; volumeKg: number };
}

/** Séance résolue, quelle que soit sa source (programme intégré ou perso). */
export interface ResolvedWorkout {
  key: string; // `${programId}/${workoutId}`
  programId: string; // 'base' ou 'base-elastiques' pour les plans intégrés
  programName: string;
  workout: Workout;
}

export interface ProgramTemplate {
  id: string; name: string; goal: string; level: string; location: string;
  sessionsPerWeek: number; durationWeeks: number; summary: string; tips: string[]; workouts: Workout[];
}

/** Suivi du corps (mensurations en cm, photos privées servies par /api/body/photos/:id). */
export const MEASUREMENT_KEYS = ['neck', 'shoulders', 'chest', 'arm', 'forearm', 'waist', 'hips', 'thigh', 'calf'] as const;
export type MeasurementKey = (typeof MEASUREMENT_KEYS)[number];
export type MeasurementValues = Partial<Record<MeasurementKey, number>>;
export const PHOTO_POSES = ['front', 'side', 'back'] as const;
export type PhotoPose = (typeof PHOTO_POSES)[number];
export interface BodyMeasurement { id: string; date: string; values: MeasurementValues }
export interface ProgressPhoto { id: string; date: string; pose: PhotoPose }
export interface BodyOverview { measurements: BodyMeasurement[]; photos: ProgressPhoto[]; months: string[] }
export interface Delta { before: number | null; after: number | null; delta: number | null }
export interface BodyComparison {
  from: string;
  to: string;
  weight: Delta;
  measurements: (Delta & { key: MeasurementKey })[];
  photos: { pose: PhotoPose; before: ProgressPhoto | null; after: ProgressPhoto | null }[];
}
