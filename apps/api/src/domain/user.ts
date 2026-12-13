import { ActivityLevel, NutritionGoal } from './nutrition';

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
  targetWeightKg: number;
  /** Programme perso actif ; null = programme intégré sur 12 mois. */
  activeCustomProgramId: string | null;
  /** Jours d'entraînement : 0 = lundi … 6 = dimanche. */
  trainingDays: number[];
  /** Semaine type : jour ("0" = lundi) → séance fixe `programId/workoutId`. Absent = séances dans l'ordre. */
  weekPlan: Record<string, string>;
  /** Changements ponctuels : date YYYY-MM-DD → séance `programId/workoutId`, ou "rest" pour un repos. */
  dayPlan: Record<string, string>;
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
}

/** Prénom utilisé dans les messages : celui du profil, sinon le premier mot du nom Google. */
export const displayFirstName = (profile: Pick<UserProfile, 'firstName'>, user: Pick<AuthUser, 'name'>) =>
  profile.firstName?.trim() || firstNameOf(user);

const WORKOUT_KEY = /^[\w-]{1,60}\/[\w-]{1,40}$/;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Garde uniquement les entrées valides du planning (clés et valeurs), pour ne jamais stocker n'importe quoi. */
export function sanitizeWeekPlan(plan: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(plan).filter(([k, v]) => /^[0-6]$/.test(k) && typeof v === 'string' && WORKOUT_KEY.test(v)),
  ) as Record<string, string>;
}

/** Comme sanitizeWeekPlan, et oublie les changements de plus de 30 jours avant `today`. */
export function sanitizeDayPlan(plan: Record<string, unknown>, today: string): Record<string, string> {
  const since = new Date(`${today}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - 30);
  const min = since.toISOString().slice(0, 10);
  return Object.fromEntries(
    Object.entries(plan)
      .filter(([k, v]) => DATE_KEY.test(k) && k >= min && typeof v === 'string' && (v === 'rest' || WORKOUT_KEY.test(v)))
      .slice(0, 366),
  ) as Record<string, string>;
}

export interface UserProfileRepository {
  findByEmail(email: string): Promise<UserProfile | null>;
  save(profile: UserProfile): Promise<UserProfile>;
}
export const USER_PROFILE_REPOSITORY = Symbol('USER_PROFILE_REPOSITORY');
