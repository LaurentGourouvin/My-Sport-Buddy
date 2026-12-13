import { computed } from 'vue';
import { BASE_PROGRAM_ID, useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';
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

/** Durée estimée : 40 s par série + temps de repos. */
export const estimateMinutes = (w: Workout) =>
  Math.round(w.exercises.reduce((t, e) => t + e.sets * (40 + e.restSeconds), 0) / 60);
