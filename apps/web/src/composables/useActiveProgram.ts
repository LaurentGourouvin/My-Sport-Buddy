import { computed } from 'vue';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';
import { buildPlan } from '../services/schedule';
import type { Workout } from '../services/types';

/** Programme actif (perso si choisi, sinon phase en cours du programme 12 mois) et prochaine séance. */
export function useActiveProgram() {
  const training = useTrainingStore();
  const programs = useProgramsStore();

  const active = computed(() => {
    const customId = training.profile?.activeCustomProgramId;
    const custom = customId ? programs.custom.find((p) => p.id === customId) : undefined;
    if (custom) return { programId: custom.id!, name: custom.name, summary: custom.description, workouts: custom.workouts, custom: true };
    const phase = training.currentPhase;
    if (!phase) return null;
    return { programId: BASE_PROGRAM_ID, name: phase.name, summary: phase.summary, workouts: phase.workouts, custom: false };
  });

  /** Séance qui suit la dernière réalisée dans ce programme. */
  const nextWorkout = computed<Workout | null>(() => {
    const p = active.value;
    if (!p || !p.workouts.length) return null;
    const keys = p.workouts.map((w) => `${p.programId}/${w.id}`);
    const last = programs.logs.find((l) => keys.includes(l.workoutId));
    if (!last) return p.workouts[0];
    return p.workouts[(keys.indexOf(last.workoutId) + 1) % p.workouts.length];
  });

  return { active, nextWorkout };
}

/** Minutes écrites dans les reps (« 25-30 min », « 1 h 30 - 3 h ») : on prend la première valeur. */
const durationFromReps = (reps: string): number | null => {
  const h = reps.match(/(\d+)\s*h\s*(\d+)?/);
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0);
  const m = reps.match(/(\d+)(?:\s*-\s*\d+)?\s*min/);
  return m ? Number(m[1]) : null;
};

/** Durée estimée : durée écrite pour le cardio, sinon 40 s par série + temps de repos. */
export const estimateMinutes = (w: Workout) =>
  Math.max(
    1,
    Math.round(
      w.exercises.reduce((t, e) => {
        const d = durationFromReps(e.reps);
        return t + (d !== null ? d * 60 * e.sets : e.sets * (40 + e.restSeconds));
      }, 0) / 60,
    ),
  );

/** Planning à partir d'une date (par défaut : aujourd'hui) pour le programme actif. */
export function usePlan(from: () => Date, days: () => number) {
  const training = useTrainingStore();
  const programs = useProgramsStore();
  const { active } = useActiveProgram();
  return computed(() =>
    buildPlan({
      from: from(),
      days: days(),
      trainingDays: training.profile?.trainingDays ?? [0, 2, 4],
      programId: active.value?.programId ?? null,
      workouts: active.value?.workouts ?? [],
      logs: programs.logs,
    }),
  );
}
