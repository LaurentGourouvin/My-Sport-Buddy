import { Workout } from './program';
import { NextTime, SetLog, WeightEntry, WorkoutLog } from './progress';

/** Charges de départ réalistes pour un pratiquant qui reprend (kg). Absent = 20 kg ; 0 = poids du corps. */
const START_KG: Record<string, number> = {
  'barbell-bench-press': 50, 'incline-dumbbell-press': 16, 'machine-shoulder-press': 30, 'cable-lateral-raise': 5,
  'triceps-pushdown': 20, 'pull-up': 0, 'machine-row': 40, 'lat-pulldown': 45, 'face-pull': 15, 'incline-dumbbell-curl': 8,
  'back-squat': 50, 'romanian-deadlift': 50, 'leg-press': 100, 'seated-leg-curl': 35, 'standing-calf-raise': 50,
};
const BIG_LIFTS = new Set(['barbell-bench-press', 'back-squat', 'romanian-deadlift', 'leg-press', 'machine-row', 'lat-pulldown']);

const COMMENTS = [
  'Bonne énergie aujourd\'hui, la dernière série était dure mais propre.',
  'Un peu fatigué, mal dormi. Séance faite quand même.',
  'Record au développé couché, trop content !',
  'Salle bondée, j\'ai dû changer l\'ordre des exercices.',
  'Les jambes brûlent, il faudra s\'étirer ce soir.',
  'Technique du squat bien meilleure, j\'ai filmé pour vérifier.',
  'Séance rapide entre midi et deux.',
  'Douleur légère à l\'épaule sur les élévations : baisser un peu la charge.',
];
const NEXT: NextTime[] = ['augmenter la charge', 'plus de reps', 'garder pareil', 'augmenter la charge', 'plus de reps', 'alléger'];

/** Générateur pseudo-aléatoire déterministe (mêmes données à chaque génération, tests stables). */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const roundTo = (kg: number, step: number) => Math.round(kg / step) * step;

function parseRange(reps: string): [number, number] {
  const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(reps.trim());
  if (!m) return [8, 12];
  return [Number(m[1]), Number(m[2] ?? m[1])];
}

/**
 * Historique fictif : séances sur les jours d'entraînement depuis `startedOn` jusqu'à la veille de `today`,
 * avec charges qui progressent, ressentis, commentaires, et pesées qui montent doucement.
 */
export function buildDemoHistory(params: {
  userEmail: string;
  programId: string;
  workouts: Workout[];
  startedOn: string;
  today: string;
  trainingDays: number[];
  startWeightKg: number;
}): { logs: WorkoutLog[]; weights: WeightEntry[] } {
  const rnd = random(42);
  const logs: WorkoutLog[] = [];
  const timesDone = new Map<string, number>();
  let next = 0;

  for (let date = params.startedOn; date < params.today; date = addDays(date, 1)) {
    if (!params.trainingDays.includes(weekday(date))) continue;
    if (rnd() < 0.12) continue; // séance sautée de temps en temps : c'est la vraie vie
    const workout = params.workouts[next % params.workouts.length];
    next++;
    const sets: SetLog[] = [];
    for (const pe of workout.exercises) {
      const n = timesDone.get(pe.exerciseId) ?? 0;
      timesDone.set(pe.exerciseId, n + 1);
      const start = START_KG[pe.exerciseId] ?? 20;
      const [low, high] = parseRange(pe.reps);
      const big = BIG_LIFTS.has(pe.exerciseId);
      const kg = start === 0 ? 0 : roundTo(start + Math.floor(n / (big ? 2 : 3)) * (big ? 2.5 : 1), start < 20 ? 1 : 2.5);
      for (let i = 0; i < pe.sets; i++) {
        const bodyweightReps = Math.min(high, low + Math.floor(n / 2));
        const reps = start === 0 ? Math.max(low, bodyweightReps - i) : Math.max(low, high - i - Math.floor(rnd() * 2));
        sets.push({ exerciseId: pe.exerciseId, setIndex: i, reps, weightKg: kg });
      }
    }
    const durationSeconds = Math.round((48 + rnd() * 22) * 60);
    const start = new Date(`${date}T18:30:00Z`);
    logs.push({
      userEmail: params.userEmail,
      date,
      workoutId: `${params.programId}/${workout.id}`,
      workoutName: workout.name,
      sets,
      startedAt: start.toISOString(),
      durationSeconds,
      rating: 3 + Math.floor(rnd() * 3),
      nextTime: NEXT[Math.floor(rnd() * NEXT.length)],
      comment: rnd() < 0.5 ? COMMENTS[Math.floor(rnd() * COMMENTS.length)] : null,
    });
  }

  // Pesées tous les 2-3 jours, ~+0,2 kg / semaine avec les variations d'eau habituelles.
  const weights: WeightEntry[] = [];
  const first = addDays(params.startedOn, -7);
  const totalDays = (Date.parse(params.today) - Date.parse(first)) / 86400000;
  for (let i = 0; i <= totalDays; i += 2 + Math.floor(rnd() * 2)) {
    const date = addDays(first, i);
    const trend = params.startWeightKg + (i / 7) * 0.2;
    weights.push({ userEmail: params.userEmail, date, weightKg: Math.round((trend + (rnd() - 0.5) * 0.8) * 10) / 10 });
  }
  return { logs, weights };
}
