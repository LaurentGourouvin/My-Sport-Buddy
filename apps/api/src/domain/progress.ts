export interface WeightEntry {
  id?: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface WeightRepository {
  findByUser(userEmail: string): Promise<WeightEntry[]>;
  save(entry: WeightEntry): Promise<WeightEntry>;
}
export const WEIGHT_REPOSITORY = Symbol('WEIGHT_REPOSITORY');

export interface SetLog {
  exerciseId: string;
  setIndex: number;
  reps: number;
  weightKg: number;
}

export interface WorkoutLog {
  id?: string;
  userEmail: string;
  date: string;
  workoutId: string;
  sets: SetLog[];
}

export interface WorkoutLogRepository {
  findByUser(userEmail: string): Promise<WorkoutLog[]>;
  save(log: WorkoutLog): Promise<WorkoutLog>;
}
export const WORKOUT_LOG_REPOSITORY = Symbol('WORKOUT_LOG_REPOSITORY');

/** Moyenne mobile sur 7 jours (lisse les variations d'eau/repas). */
export function weeklyAverages(entries: WeightEntry[]): { weekStart: string; avgKg: number }[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const buckets = new Map<string, number[]>();
  for (const e of sorted) {
    const d = new Date(`${e.date}T00:00:00Z`);
    const day = (d.getUTCDay() + 6) % 7; // lundi = 0
    d.setUTCDate(d.getUTCDate() - day);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, [...(buckets.get(key) ?? []), e.weightKg]);
  }
  return [...buckets.entries()].map(([weekStart, ws]) => ({
    weekStart,
    avgKg: Math.round((ws.reduce((s, w) => s + w, 0) / ws.length) * 10) / 10,
  }));
}

/** Double progression : si toutes les séries atteignent le haut de la fourchette, augmenter la charge. */
export function suggestNextWeight(lastSets: SetLog[], repRange: [number, number], incrementKg = 2.5): number | null {
  if (lastSets.length === 0) return null;
  const current = Math.max(...lastSets.map((s) => s.weightKg));
  const allTop = lastSets.every((s) => s.reps >= repRange[1]);
  return allTop ? current + incrementKg : current;
}
