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
  /** Numéro (1, 2…) du superset dont la série faisait partie, absent sinon. */
  superset?: number;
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

/** Lundi (YYYY-MM-DD) de la semaine d'une date, en UTC. */
export function weekStartOf(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // lundi = 0
  return d.toISOString().slice(0, 10);
}

/** Moyenne mobile sur 7 jours (lisse les variations d'eau/repas). */
export function weeklyAverages(entries: WeightEntry[]): { weekStart: string; avgKg: number }[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const buckets = new Map<string, number[]>();
  for (const e of sorted) {
    const key = weekStartOf(e.date);
    buckets.set(key, [...(buckets.get(key) ?? []), e.weightKg]);
  }
  return [...buckets.entries()].map(([weekStart, ws]) => ({
    weekStart,
    avgKg: Math.round((ws.reduce((s, w) => s + w, 0) / ws.length) * 10) / 10,
  }));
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

/** Correction d'une série déjà enregistrée (charge ou résistance de l'élastique, reps). */
export type SetEdit = Pick<SetLog, 'exerciseId' | 'setIndex' | 'reps' | 'weightKg'>;

/**
 * Corrige les séries d'une séance après coup : seules les séries existantes changent
 * (même exercice, même n° de série) ; on n'en ajoute ni n'en retire.
 */
export function editSets(sets: SetLog[], edits: SetEdit[]): SetLog[] {
  const key = (s: Pick<SetLog, 'exerciseId' | 'setIndex'>) => `${s.exerciseId}#${s.setIndex}`;
  const byKey = new Map(edits.map((e) => [key(e), e]));
  return sets.map((s) => {
    const e = byKey.get(key(s));
    return e ? { ...s, reps: e.reps, weightKg: e.weightKg } : s;
  });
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

// ---------- Historique paginé ----------

export const HISTORY_PAGE_SIZE = 10;

export interface HistoryWeek {
  /** Lundi de la semaine. */
  weekStart: string;
  /** Totaux de la semaine sur tout le mois choisi, pas seulement la page. */
  sessions: number;
  volumeKg: number;
  durationSeconds: number;
  logs: WorkoutLog[];
}

export interface HistoryPage {
  /** Mois affiché (YYYY-MM), null s'il n'y a aucune séance. */
  month: string | null;
  /** Mois qui ont au moins une séance, du plus récent au plus ancien. */
  months: { month: string; sessions: number }[];
  total: number;
  page: number;
  pageCount: number;
  weeks: HistoryWeek[];
}

const monthOf = (log: WorkoutLog) => log.date.slice(0, 7);
/** Tri stable : à date égale, on garde l'ordre du dépôt (le plus récent enregistré d'abord). */
const byNewest = (a: WorkoutLog, b: WorkoutLog) => b.date.localeCompare(a.date);

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

/**
 * Historique d'un mois, regroupé par semaine (lundi), paginé par séance.
 * Sans mois demandé, on prend le plus récent qui a des séances.
 */
export function historyPage(logs: WorkoutLog[], query: { month?: string; page?: number; pageSize?: number } = {}): HistoryPage {
  const sorted = [...logs].sort(byNewest);
  const byMonth = groupBy(sorted, monthOf);
  const months = [...byMonth.entries()].map(([month, list]) => ({ month, sessions: list.length }));
  const month = query.month ?? months[0]?.month ?? null;
  const inMonth = month ? byMonth.get(month) ?? [] : [];

  const pageSize = query.pageSize ?? HISTORY_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(inMonth.length / pageSize));
  const page = Math.min(Math.max(1, query.page ?? 1), pageCount);
  const pageLogs = inMonth.slice((page - 1) * pageSize, page * pageSize);

  const monthWeeks = groupBy(inMonth, (l) => weekStartOf(l.date));
  const weeks = [...groupBy(pageLogs, (l) => weekStartOf(l.date)).entries()].map(([weekStart, list]) => {
    const all = monthWeeks.get(weekStart) ?? list;
    return {
      weekStart,
      sessions: all.length,
      volumeKg: all.reduce((v, l) => v + totalVolume(l.sets), 0),
      durationSeconds: all.reduce((v, l) => v + (l.durationSeconds ?? 0), 0),
      logs: list,
    };
  });
  return { month, months, total: inMonth.length, page, pageCount, weeks };
}
