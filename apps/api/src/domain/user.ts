export interface AuthUser {
  email: string;
  name: string;
  picture?: string;
}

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
}

export interface UserProfileRepository {
  findByEmail(email: string): Promise<UserProfile | null>;
  save(profile: UserProfile): Promise<UserProfile>;
}
export const USER_PROFILE_REPOSITORY = Symbol('USER_PROFILE_REPOSITORY');
