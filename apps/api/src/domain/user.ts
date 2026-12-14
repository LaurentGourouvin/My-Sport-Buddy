import { ActivityLevel, NutritionGoal } from './nutrition';
import { PlanStartDates } from './plan-phase';
import { PlannedLoads } from './planned-loads';
import { DayPlan, WeekPlan } from './schedule';

export interface AuthUser {
  email: string;
  name: string;
  picture?: string;
}

/** Prénom affiché : premier mot du nom Google. */
export const firstNameOf = (user: Pick<AuthUser, 'name'>) => user.name.trim().split(/\s+/)[0] ?? '';

/** Inscriptions fermées : seule la liste blanche peut se connecter. */
export function isEmailAllowed(email: string | undefined, allowList: string[]): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return allowList.map((e) => e.trim().toLowerCase()).filter(Boolean).includes(normalized);
}

export interface UserProfile {
  email: string;
  heightCm: number | null;
  birthYear: number | null;
  sex: 'male' | 'female';
  programStartDate: string; // YYYY-MM-DD
  /** Départ propre à un plan intégré quand on a changé de phase avant la date (voir domain/plan-phase). */
  planStartDates: PlanStartDates;
  targetWeightKg: number;
  /** Programmes suivis en parallèle (3 au plus) : `base` (plan 12 mois) ou id d'un programme perso. Le premier est le principal. */
  programIds: string[];
  /** Jours d'entraînement : 0 = lundi … 6 = dimanche. */
  trainingDays: number[];
  /**
   * Semaine type : jour ("0" = lundi) → programmes (rotation) ou séances fixes (`programId/workoutId`).
   * Absent = le programme principal, dans l'ordre.
   */
  weekPlan: WeekPlan;
  /** Changements ponctuels : date YYYY-MM-DD → programmes ou séances, ou ["rest"] pour un repos. */
  dayPlan: DayPlan;
  /** Prénom choisi à l'accueil ; null = celui du compte Google. */
  firstName: string | null;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  /** Fin de l'accueil (profil complété). null = l'accueil s'affiche à la connexion. */
  onboardedAt: string | null;
  /** Visite guidée terminée ou passée. null = elle se lance (ou se relance depuis Réglages). */
  tourDoneAt: string | null;
  /** Heure du rappel d'entraînement (HH:MM, heure locale) ; null = rappels coupés. */
  reminderTime: string | null;
  /** Fuseau IANA de l'utilisateur (envoyé par le navigateur), pour l'heure du rappel. */
  timeZone: string;
  /** Dernier jour (local) où le rappel a été traité : un seul rappel par jour. Géré par le serveur. */
  lastReminderOn: string | null;
  /** Palier de charge choisi par exercice (kg), sinon celui du matériel (voir domain/progression). */
  loadIncrements: Record<string, number>;
  /** Charges notées à l'avance pour des séances prévues (voir domain/planned-loads). */
  plannedLoads: PlannedLoads;
  /** Reps notées à l'avance, même forme. */
  plannedReps: PlannedLoads;
}

/** Prénom utilisé dans les messages : celui du profil, sinon le premier mot du nom Google. */
export const displayFirstName = (profile: Pick<UserProfile, 'firstName'>, user: Pick<AuthUser, 'name'>) =>
  profile.firstName?.trim() || firstNameOf(user);

export interface UserProfileRepository {
  findByEmail(email: string): Promise<UserProfile | null>;
  save(profile: UserProfile): Promise<UserProfile>;
}
export const USER_PROFILE_REPOSITORY = Symbol('USER_PROFILE_REPOSITORY');
