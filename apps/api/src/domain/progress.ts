export interface WeightEntry {
  id?: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface WeightRepository {
  findByUser(userEmail: string): Promise<WeightEntry[]>;
  save(entry: WeightEntry): Promise<WeightEntry>;
  deleteByUser(userEmail: string): Promise<void>;
}
export const WEIGHT_REPOSITORY = Symbol('WEIGHT_REPOSITORY');

export interface SetLog {
  exerciseId: string;
  setIndex: number;
  reps: number;
  weightKg: number;
}

export type NextTime = 'augmenter la charge' | 'plus de reps' | 'garder pareil' | 'alléger';

export interface WorkoutLog {
  id?: string;
  userEmail: string;
  date: string;
  workoutId: string;
  /** Nom de la séance au moment où elle a été faite (le programme peut changer ensuite). */
  workoutName?: string | null;
  sets: SetLog[];
  startedAt?: string | null;
  durationSeconds?: number | null;
  /** Ressenti de 1 (dur / pas aimé) à 5 (top). */
  rating?: number | null;
  nextTime?: NextTime | null;
  comment?: string | null;
  /** Message d'encouragement tiré à la fin de la séance. */
  encouragementId?: number | null;
}

export interface WorkoutLogRepository {
  findByUser(userEmail: string): Promise<WorkoutLog[]>;
  findOne(userEmail: string, id: string): Promise<WorkoutLog | null>;
  save(log: WorkoutLog): Promise<WorkoutLog>;
  deleteByUser(userEmail: string): Promise<void>;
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

/** Objets de référence pour rendre le tonnage parlant (masses approximatives). */
export const VOLUME_REFERENCES = [
  { id: 'elephant', label: 'éléphant', plural: 'éléphants', kg: 6000 },
  { id: 'car', label: 'voiture', plural: 'voitures', kg: 1200 },
  { id: 'piano', label: 'piano à queue', plural: 'pianos à queue', kg: 400 },
  { id: 'motorbike', label: 'moto', plural: 'motos', kg: 200 },
  { id: 'sumo', label: 'sumo', plural: 'sumos', kg: 150 },
  { id: 'washing-machine', label: 'machine à laver', plural: 'machines à laver', kg: 70 },
] as const;

export interface WorkoutSummary {
  volumeKg: number;
  sets: number;
  reps: number;
  comparisons: { id: string; label: string; count: number }[];
  personalRecords: { exerciseId: string; weightKg: number; previousKg: number | null }[];
}

/** Tonnage = somme charge × répétitions. */
export function totalVolume(sets: SetLog[]): number {
  return Math.round(sets.reduce((t, s) => t + s.weightKg * s.reps, 0));
}

/** Équivalences : on garde celles qui donnent au moins 0,5 objet, de la plus grosse à la plus petite. */
export function volumeComparisons(volumeKg: number): WorkoutSummary['comparisons'] {
  return VOLUME_REFERENCES.map((r) => {
    const count = Math.round((volumeKg / r.kg) * 10) / 10;
    return { id: r.id, label: count >= 2 ? r.plural : r.label, count };
  }).filter((c) => c.count >= 0.5);
}

/** Records : charge max d'un exercice supérieure à toutes les séances précédentes. */
export function personalRecords(current: SetLog[], history: WorkoutLog[]): WorkoutSummary['personalRecords'] {
  const best = new Map<string, number>();
  for (const log of history) for (const s of log.sets) if (s.reps > 0) best.set(s.exerciseId, Math.max(best.get(s.exerciseId) ?? 0, s.weightKg));
  const now = new Map<string, number>();
  for (const s of current) if (s.reps > 0 && s.weightKg > 0) now.set(s.exerciseId, Math.max(now.get(s.exerciseId) ?? 0, s.weightKg));
  return [...now.entries()]
    .filter(([id, kg]) => kg > (best.get(id) ?? 0))
    .map(([exerciseId, weightKg]) => ({ exerciseId, weightKg, previousKg: best.get(exerciseId) ?? null }));
}

export function summarizeWorkout(current: SetLog[], history: WorkoutLog[]): WorkoutSummary {
  const volumeKg = totalVolume(current);
  return {
    volumeKg,
    sets: current.length,
    reps: current.reduce((t, s) => t + s.reps, 0),
    comparisons: volumeComparisons(volumeKg),
    personalRecords: personalRecords(current, history),
  };
}
