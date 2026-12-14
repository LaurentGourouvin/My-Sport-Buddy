import { computed } from 'vue';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';
import { durationSeconds } from '../services/duration';
import { restRounds } from '../services/superset';
import { customMilestone, phaseMilestone, type ProgramMilestone } from '../services/milestone';
import { buildPlan } from '../services/schedule';
import type { Workout } from '../services/types';

/** Programme actif (perso si choisi, sinon phase en cours du programme 12 mois) et prochaine séance. */
export function useActiveProgram() {
  const training = useTrainingStore();
  const programs = useProgramsStore();

  const active = computed(() => {
    const customId = training.profile?.activeCustomProgramId;
    const custom = customId ? programs.custom.find((p) => p.id === customId) : undefined;
    if (custom) return { programId: custom.id!, name: custom.name, summary: custom.description, workouts: custom.workouts, custom: true, program: custom };
    const phase = training.currentPhase;
    if (!phase) return null;
    return { programId: BASE_PROGRAM_ID, name: phase.name, summary: phase.summary, workouts: phase.workouts, custom: false, program: null };
  });

  /** Où en est le programme actif : semaine en cours, date de fin, jours restants. */
  const milestone = computed<ProgramMilestone | null>(() => {
    const p = active.value;
    if (!p) return null;
    if (p.program) return customMilestone(p.program.startedOn, p.program.durationWeeks);
    const phase = training.currentPhase;
    const profile = training.profile;
    if (!phase || !profile) return null;
    const idx = training.phases.findIndex((x) => x.id === phase.id);
    return phaseMilestone(profile.programStartDate, phase, idx >= 0 ? training.phases[idx + 1] : undefined);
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

  return { active, nextWorkout, milestone };
}


/** Durée estimée : durée écrite pour le cardio, sinon 40 s par série + temps de repos (une fois par tour dans un superset). */
export const estimateMinutes = (w: Workout) => {
  const rest = restRounds(w.exercises);
  const seconds = w.exercises.reduce((total, e, i) => {
    const d = durationSeconds(e.reps);
    return total + (d === null ? e.sets * 40 + rest[i] : d * e.sets);
  }, 0);
  return Math.max(1, Math.round(seconds / 60));
};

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
      weekPlan: training.profile?.weekPlan ?? {},
      dayPlan: training.profile?.dayPlan ?? {},
    }),
  );
}
