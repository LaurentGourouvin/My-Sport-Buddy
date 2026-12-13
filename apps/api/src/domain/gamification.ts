import { personalRecords, totalVolume, WeightEntry, weekStartOf, WorkoutLog } from './progress';
import { UserProfile } from './user';

/**
 * Motivation : XP, niveaux, série de semaines, badges, défi du mois et bilan du mois.
 * Tout est recalculé à partir de l'historique (séances, pesées, profil) : rien n'est stocké,
 * donc rien ne peut se désynchroniser, et les données passées comptent dès le premier affichage.
 */

export const XP = {
  session: 50,
  /** Par tranche de 1 000 kg soulevés dans la séance, plafonné. */
  perTonne: 5,
  tonnageCap: 50,
  record: 25,
  /** Semaine où toutes les séances prévues sont faites. */
  fullWeek: 100,
  /** Une pesée par semaine au plus rapporte des points. */
  weighIn: 10,
} as const;

/** XP totale pour atteindre un niveau : 0, 100, 300, 600, 1000… (chaque niveau demande 100 de plus). */
export const xpForLevel = (level: number) => (100 * (level - 1) * level) / 2;

export function levelOf(xp: number): { level: number; levelXp: number; levelSpan: number } {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return { level, levelXp: xp - xpForLevel(level), levelSpan: xpForLevel(level + 1) - xpForLevel(level) };
}

type BadgeKind = 'sessions' | 'tonnage' | 'streak' | 'records' | 'session-volume' | 'weigh-ins' | 'trio' | 'target-weight';

interface BadgeDef {
  id: string;
  kind: BadgeKind;
  target: number;
}

/** Ordre d'affichage. Les ids sont stables (clés de traduction côté web). */
export const BADGES: readonly BadgeDef[] = [
  { id: 'first-session', kind: 'sessions', target: 1 },
  { id: 'sessions-10', kind: 'sessions', target: 10 },
  { id: 'sessions-25', kind: 'sessions', target: 25 },
  { id: 'sessions-50', kind: 'sessions', target: 50 },
  { id: 'sessions-100', kind: 'sessions', target: 100 },
  { id: 'tonnage-10t', kind: 'tonnage', target: 10_000 },
  { id: 'tonnage-50t', kind: 'tonnage', target: 50_000 },
  { id: 'tonnage-100t', kind: 'tonnage', target: 100_000 },
  { id: 'tonnage-500t', kind: 'tonnage', target: 500_000 },
  { id: 'elephant-session', kind: 'session-volume', target: 6_000 },
  { id: 'first-record', kind: 'records', target: 1 },
  { id: 'records-10', kind: 'records', target: 10 },
  { id: 'records-50', kind: 'records', target: 50 },
  { id: 'strength-trio', kind: 'trio', target: 3 },
  { id: 'streak-4', kind: 'streak', target: 4 },
  { id: 'streak-12', kind: 'streak', target: 12 },
  { id: 'weigh-ins-10', kind: 'weigh-ins', target: 10 },
  { id: 'target-weight', kind: 'target-weight', target: 1 },
];

/** Exercices du badge « trio de force » : un vrai record (charge battue) sur chacun. */
export const TRIO_EXERCISES = ['machine-chest-press', 'leg-press', 'lat-pulldown'] as const;

export interface Badge {
  id: string;
  earnedOn: string | null;
  /** Séance qui l'a débloqué (pour l'écran de fin de séance). */
  logId: string | null;
  progress: number;
  target: number;
}

export interface LogReward {
  logId: string;
  xp: number;
  breakdown: { session: number; tonnage: number; records: number; fullWeek: number };
  badges: string[];
  /** Niveau après cette séance, et s'il vient d'être atteint. */
  level: number;
  levelUp: boolean;
}

export interface Challenge {
  month: string;
  sessions: { done: number; target: number };
  tonnage: { done: number; target: number };
}

export interface Gamification {
  xp: number;
  level: number;
  levelXp: number;
  levelSpan: number;
  /** Semaines complètes d'affilée (la semaine en cours ne casse pas la série tant qu'elle n'est pas finie). */
  streakWeeks: number;
  bestStreak: number;
  /** Semaine en cours : séances faites / prévues. */
  week: { done: number; target: number };
  badges: Badge[];
  challenge: Challenge;
}

export interface GamificationInput {
  logs: WorkoutLog[];
  weights: WeightEntry[];
  profile: Pick<UserProfile, 'trainingDays' | 'targetWeightKg' | 'nutritionGoal'>;
  /** YYYY-MM-DD. */
  today: string;
}

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Séances du plus ancien au plus récent ; à date égale, l'ordre d'enregistrement (les logs arrivent du plus récent au plus ancien). */
const chronological = (logs: WorkoutLog[]) =>
  logs.map((log, i) => ({ log, i })).sort((a, b) => a.log.date.localeCompare(b.log.date) || b.i - a.i).map((x) => x.log);

const weeklyTarget = (profile: GamificationInput['profile']) => Math.max(1, profile.trainingDays.length);

/** Rejoue l'historique dans l'ordre : XP de chaque séance et badges dans l'ordre où ils tombent. */
class Replay {
  xp = 0;
  sessions = 0;
  tonnage = 0;
  records = 0;
  maxSessionVolume = 0;
  trio = new Set<string>();
  streak = 0;
  bestStreak = 0;
  weighIns = 0;
  targetReached = false;
  readonly earned = new Map<string, { date: string; logId: string | null }>();
  readonly rewards: LogReward[] = [];
  private readonly weekCount = new Map<string, number>();
  private readonly completedWeeks = new Set<string>();

  constructor(private readonly target: number) {}

  /** Meilleure charge par exercice jusqu'ici (même règle que personalRecords, sans tout relire à chaque séance). */
  private readonly best = new Map<string, number>();

  addLog(log: WorkoutLog): void {
    const before = levelOf(this.xp).level;
    const volume = totalVolume(log.sets);
    const realRecords = this.recordsOf(log);
    const week = weekStartOf(log.date);
    const count = (this.weekCount.get(week) ?? 0) + 1;
    this.weekCount.set(week, count);
    const completesWeek = count === this.target && !this.completedWeeks.has(week);
    if (completesWeek) this.completeWeek(week);

    const breakdown = {
      session: XP.session,
      tonnage: Math.min(XP.tonnageCap, Math.floor(volume / 1000) * XP.perTonne),
      records: realRecords.length * XP.record,
      fullWeek: completesWeek ? XP.fullWeek : 0,
    };
    const xp = Object.values(breakdown).reduce((a, b) => a + b, 0);
    this.xp += xp;
    this.sessions++;
    this.tonnage += volume;
    this.records += realRecords.length;
    this.maxSessionVolume = Math.max(this.maxSessionVolume, volume);
    for (const r of realRecords) if ((TRIO_EXERCISES as readonly string[]).includes(r.exerciseId)) this.trio.add(r.exerciseId);

    const badges = this.award(log.date, log.id ?? null);
    const after = levelOf(this.xp).level;
    if (log.id) this.rewards.push({ logId: log.id, xp, breakdown, badges, level: after, levelUp: after > before });
  }

  /** Vrais records : charge battue sur un exercice déjà fait (une première fois ne compte pas). */
  private recordsOf(log: WorkoutLog): { exerciseId: string }[] {
    const top = new Map<string, number>();
    for (const s of log.sets) if (s.reps > 0 && s.weightKg > 0) top.set(s.exerciseId, Math.max(top.get(s.exerciseId) ?? 0, s.weightKg));
    const records = [...top.entries()].filter(([id, kg]) => this.best.has(id) && kg > this.best.get(id)!).map(([exerciseId]) => ({ exerciseId }));
    for (const s of log.sets) if (s.reps > 0) this.best.set(s.exerciseId, Math.max(this.best.get(s.exerciseId) ?? 0, s.weightKg));
    return records;
  }

  addWeighIn(entry: WeightEntry, isNewWeek: boolean, reachesTarget: boolean): void {
    this.weighIns++;
    if (isNewWeek) this.xp += XP.weighIn;
    if (reachesTarget) this.targetReached = true;
    this.award(entry.date, null);
  }

  /** La série compte les semaines complètes consécutives. */
  private completeWeek(week: string): void {
    this.streak = this.completedWeeks.has(addDays(week, -7)) ? this.streak + 1 : 1;
    this.completedWeeks.add(week);
    this.bestStreak = Math.max(this.bestStreak, this.streak);
  }

  currentStreak(today: string): number {
    const thisWeek = weekStartOf(today);
    // Semaine en cours pas encore finie : la série court jusqu'à la semaine dernière.
    let week = this.completedWeeks.has(thisWeek) ? thisWeek : addDays(thisWeek, -7);
    let n = 0;
    while (this.completedWeeks.has(week)) {
      n++;
      week = addDays(week, -7);
    }
    return n;
  }

  progressOf(kind: BadgeKind): number {
    switch (kind) {
      case 'sessions': return this.sessions;
      case 'tonnage': return this.tonnage;
      case 'streak': return this.bestStreak;
      case 'records': return this.records;
      case 'session-volume': return this.maxSessionVolume;
      case 'weigh-ins': return this.weighIns;
      case 'trio': return this.trio.size;
      case 'target-weight': return this.targetReached ? 1 : 0;
    }
  }

  private award(date: string, logId: string | null): string[] {
    const fresh = BADGES.filter((b) => !this.earned.has(b.id) && this.progressOf(b.kind) >= b.target).map((b) => b.id);
    for (const id of fresh) this.earned.set(id, { date, logId });
    return fresh;
  }

  weekDone(week: string): number {
    return this.weekCount.get(week) ?? 0;
  }
}

const reachedTarget = (weightKg: number, profile: GamificationInput['profile']) =>
  profile.nutritionGoal === 'cut' ? weightKg <= profile.targetWeightKg : weightKg >= profile.targetWeightKg;

function replay(input: GamificationInput): Replay {
  const target = weeklyTarget(input.profile);
  const state = new Replay(target);
  const logs = chronological(input.logs);
  const weights = [...input.weights].sort((a, b) => a.date.localeCompare(b.date));
  // L'objectif de poids ne compte que s'il est franchi (pas si la première pesée y était déjà).
  const startsAtTarget = weights.length > 0 && reachedTarget(weights[0].weightKg, input.profile);
  const weighWeeks = new Set<string>();
  let w = 0;
  for (const log of logs) {
    while (w < weights.length && weights[w].date <= log.date) state.addWeighIn(...weighIn(weights[w++]));
    state.addLog(log);
  }
  while (w < weights.length) state.addWeighIn(...weighIn(weights[w++]));
  return state;

  function weighIn(entry: WeightEntry): [WeightEntry, boolean, boolean] {
    const week = weekStartOf(entry.date);
    const isNewWeek = !weighWeeks.has(week);
    weighWeeks.add(week);
    return [entry, isNewWeek, !startsAtTarget && reachedTarget(entry.weightKg, input.profile)];
  }
}

const daysInMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

/**
 * Défi du mois : autant de séances que le rythme choisi sur le mois, et un tonnage un peu au-dessus
 * de la moyenne récente (5 % de plus que les 90 derniers jours, ramené au nombre de séances visé).
 */
export function monthlyChallenge(input: GamificationInput): Challenge {
  const month = input.today.slice(0, 7);
  const sessionsTarget = Math.max(1, Math.round((daysInMonth(month) / 7) * weeklyTarget(input.profile)));
  const since = addDays(`${month}-01`, -90);
  const recent = input.logs.filter((l) => l.date >= since && l.date < `${month}-01`);
  const avg = recent.length ? recent.reduce((t, l) => t + totalVolume(l.sets), 0) / recent.length : 0;
  const tonnageTarget = Math.max(5_000, Math.round((avg * sessionsTarget * 1.05) / 1000) * 1000);
  const inMonth = input.logs.filter((l) => l.date.startsWith(month));
  return {
    month,
    sessions: { done: inMonth.length, target: sessionsTarget },
    tonnage: { done: inMonth.reduce((t, l) => t + totalVolume(l.sets), 0), target: tonnageTarget },
  };
}

export function computeGamification(input: GamificationInput): Gamification {
  const state = replay(input);
  const target = weeklyTarget(input.profile);
  return {
    xp: state.xp,
    ...levelOf(state.xp),
    streakWeeks: state.currentStreak(input.today),
    bestStreak: state.bestStreak,
    week: { done: state.weekDone(weekStartOf(input.today)), target },
    badges: BADGES.map((b) => {
      const earned = state.earned.get(b.id);
      return {
        id: b.id, earnedOn: earned?.date ?? null, logId: earned?.logId ?? null,
        progress: Math.min(b.target, state.progressOf(b.kind)), target: b.target,
      };
    }),
    challenge: monthlyChallenge(input),
  };
}

/** Récompenses d'une séance (XP, badges, niveau) pour l'écran de fin de séance. */
export function rewardFor(input: GamificationInput, logId: string): LogReward | null {
  return replay(input).rewards.find((r) => r.logId === logId) ?? null;
}

export interface MonthlyWrapped {
  month: string;
  sessions: number;
  volumeKg: number;
  durationSeconds: number;
  sets: number;
  activeDays: number;
  /** Exercice le plus pratiqué (en séries). */
  favoriteExercise: { exerciseId: string; sets: number } | null;
  bestSession: { logId: string | null; date: string; name: string | null; volumeKg: number } | null;
  records: { exerciseId: string; weightKg: number; previousKg: number; date: string }[];
  xp: number;
  badges: string[];
  /** Mois précédent, pour comparer. */
  previous: { sessions: number; volumeKg: number };
}

/** Bilan d'un mois, façon « Wrapped ». */
export function monthlyWrapped(input: GamificationInput, month: string): MonthlyWrapped {
  const logs = chronological(input.logs);
  const prevMonth = addDays(`${month}-01`, -1).slice(0, 7);
  const inMonth = logs.filter((l) => l.date.startsWith(month));
  const inPrev = logs.filter((l) => l.date.startsWith(prevMonth));

  const setsByExercise = new Map<string, number>();
  for (const l of inMonth) for (const s of l.sets) setsByExercise.set(s.exerciseId, (setsByExercise.get(s.exerciseId) ?? 0) + 1);
  const favorite = [...setsByExercise.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  const best = inMonth.reduce<WorkoutLog | null>((top, l) => (!top || totalVolume(l.sets) > totalVolume(top.sets) ? l : top), null);

  const records = inMonth.flatMap((l) =>
    personalRecords(l.sets, logs.slice(0, logs.indexOf(l)))
      .filter((r): r is typeof r & { previousKg: number } => r.previousKg !== null)
      .map((r) => ({ ...r, date: l.date })),
  );

  const state = replay(input);
  const monthIds = new Set(inMonth.map((l) => l.id));
  return {
    month,
    sessions: inMonth.length,
    volumeKg: inMonth.reduce((t, l) => t + totalVolume(l.sets), 0),
    durationSeconds: inMonth.reduce((t, l) => t + (l.durationSeconds ?? 0), 0),
    sets: inMonth.reduce((t, l) => t + l.sets.length, 0),
    activeDays: new Set(inMonth.map((l) => l.date)).size,
    favoriteExercise: favorite ? { exerciseId: favorite[0], sets: favorite[1] } : null,
    bestSession: best ? { logId: best.id ?? null, date: best.date, name: best.workoutName ?? null, volumeKg: totalVolume(best.sets) } : null,
    records,
    xp: state.rewards.filter((r) => monthIds.has(r.logId)).reduce((t, r) => t + r.xp, 0),
    badges: [...state.earned.entries()].filter(([, e]) => e.date.startsWith(month)).map(([id]) => id),
    previous: { sessions: inPrev.length, volumeKg: inPrev.reduce((t, l) => t + totalVolume(l.sets), 0) },
  };
}
