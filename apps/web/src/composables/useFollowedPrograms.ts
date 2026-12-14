import { computed } from 'vue';
import { isBuiltInPlan, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';
import { durationSeconds } from '../services/duration';
import { restRounds } from '../services/superset';
import { customMilestone, phaseMilestone, planStartOf, type ProgramMilestone } from '../services/milestone';
import { buildPlan, type ScheduleParams } from '../services/schedule';
import type { CustomProgram, Workout } from '../services/types';

/** Programme suivi, résolu : perso, ou phase en cours d'un plan 12 mois (salle ou élastiques). */
export interface FollowedProgram {
  programId: string;
  name: string;
  summary: string;
  workouts: Workout[];
  custom: boolean;
  /** Programme perso (null pour un plan 12 mois). */
  program: CustomProgram | null;
  /** Où il en est : semaine en cours, date de fin, jours restants. */
  milestone: ProgramMilestone | null;
}

/** Programmes suivis en parallèle (3 au plus), le principal en premier, et le planning qui en découle. */
export function useFollowedPrograms() {
  const training = useTrainingStore();
  const programs = useProgramsStore();

  function resolve(id: string): FollowedProgram | null {
    if (!isBuiltInPlan(id)) {
      const custom = programs.custom.find((p) => p.id === id);
      if (!custom) return null;
      const milestone = customMilestone(custom.startedOn, custom.durationWeeks);
      return { programId: id, name: custom.name, summary: custom.description, workouts: custom.workouts, custom: true, program: custom, milestone };
    }
    const phase = training.currentPhaseOf(id);
    const profile = training.profile;
    if (!phase || !profile) return null;
    const phases = training.phasesOf(id);
    const idx = phases.findIndex((x) => x.id === phase.id);
    const milestone = phaseMilestone(planStartOf(profile, id), phase, idx >= 0 ? phases[idx + 1] : undefined);
    return { programId: id, name: phase.name, summary: phase.summary, workouts: phase.workouts, custom: false, program: null, milestone };
  }

  const followed = computed(() => (training.profile?.programIds ?? []).map(resolve).filter((p): p is FollowedProgram => !!p));
  const main = computed(() => followed.value[0] ?? null);
  const byId = (id: string) => followed.value.find((p) => p.programId === id);
  const isFollowed = (id: string) => !!training.profile?.programIds.includes(id);

  /** Paramètres du planning (jours, semaine type, changements ponctuels) pour les programmes suivis. */
  const schedule = computed<ScheduleParams>(() => ({
    trainingDays: training.profile?.trainingDays ?? [0, 2, 4],
    programs: followed.value.map((p) => ({ programId: p.programId, workouts: p.workouts })),
    weekPlan: training.profile?.weekPlan ?? {},
    dayPlan: training.profile?.dayPlan ?? {},
  }));

  return { followed, main, byId, isFollowed, schedule };
}

/** Durée estimée : durée écrite (cardio, gainage) ou 40 s par série, + temps de repos (une fois par tour dans un superset). */
export const estimateMinutes = (w: Workout) => {
  const rest = restRounds(w.exercises);
  const seconds = w.exercises.reduce((total, e, i) => {
    return total + (durationSeconds(e.reps) ?? 40) * e.sets + rest[i];
  }, 0);
  return Math.max(1, Math.round(seconds / 60));
};

/** Planning à partir d'une date (par défaut : aujourd'hui) pour les programmes suivis. */
export function usePlan(from: () => Date, days: () => number) {
  const programs = useProgramsStore();
  const { schedule } = useFollowedPrograms();
  return computed(() => buildPlan({ ...schedule.value, from: from(), days: days(), logs: programs.logs }));
}
