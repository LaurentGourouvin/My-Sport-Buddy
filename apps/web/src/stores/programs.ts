import { defineStore } from 'pinia';
import { computed, ref, toRaw } from 'vue';
import { i18n } from '../i18n';
import { api } from '../services/api';
import type { CustomProgram, ExerciseTarget, HistoryPage, ProgramTemplate, ResolvedWorkout, WorkoutLog, WorkoutRecap } from '../services/types';
import { useTrainingStore } from './training';

export const BASE_PROGRAM_ID = 'base';

export const useProgramsStore = defineStore('programs', () => {
  const custom = ref<CustomProgram[]>([]);
  const logs = ref<WorkoutLog[]>([]);
  const loaded = ref(false);

  async function load(force = false) {
    if (loaded.value && !force) return;
    [custom.value, logs.value] = await Promise.all([
      api<CustomProgram[]>('/custom-programs'),
      api<WorkoutLog[]>('/workouts'),
    ]);
    loaded.value = true;
  }

  async function save(program: CustomProgram): Promise<CustomProgram> {
    const { name, description, workouts, durationWeeks, startedOn } = program;
    const body = JSON.stringify({ name, description, workouts, durationWeeks: durationWeeks ?? null, startedOn: startedOn ?? undefined });
    const saved = program.id
      ? await api<CustomProgram>(`/custom-programs/${program.id}`, { method: 'PUT', body })
      : await api<CustomProgram>('/custom-programs', { method: 'POST', body });
    await load(true);
    return saved;
  }

  /** Copie un modèle du catalogue dans « Mes programmes » et l'active. */
  async function adoptTemplate(tpl: ProgramTemplate): Promise<CustomProgram> {
    const saved = await save({
      name: tpl.name, description: tpl.summary, workouts: structuredClone(toRaw(tpl).workouts), durationWeeks: tpl.durationWeeks,
    });
    await useTrainingStore().saveProfile({ activeCustomProgramId: saved.id! });
    return saved;
  }

  async function remove(id: string) {
    await api(`/custom-programs/${id}`, { method: 'DELETE' });
    await load(true);
  }

  async function logWorkout(log: WorkoutLog): Promise<WorkoutRecap> {
    const result = await api<WorkoutRecap>('/workouts', { method: 'POST', body: JSON.stringify(log) });
    logs.value = await api<WorkoutLog[]>('/workouts');
    return result;
  }

  async function saveFeedback(id: string, feedback: Pick<WorkoutLog, 'rating' | 'nextTime' | 'comment'>) {
    await api(`/workouts/${id}`, { method: 'PATCH', body: JSON.stringify(feedback) });
    logs.value = await api<WorkoutLog[]>('/workouts');
  }

  const recap = (id: string) => api<WorkoutRecap>(`/workouts/${id}/recap`);
  /** Historique d'un mois (le plus récent par défaut), groupé par semaine et paginé côté API. */
  const history = (month: string | null, page = 1) =>
    api<HistoryPage>(`/workouts/history?${new URLSearchParams({ ...(month ? { month } : {}), page: String(page) })}`);

  /** Surcharge progressive : objectifs série par série de la prochaine séance, alignés sur ses exercices. */
  /** Objectifs de la séance ; `swaps` : exercices remplacés (position → id), pour viser l'exercice réellement fait. */
  const targets = (key: string, swaps: Record<string, string> = {}) => {
    const swapped = Object.entries(swaps).map(([position, id]) => `${position}:${id}`).join(',');
    return api<(ExerciseTarget | null)[]>(`/workouts/targets?${new URLSearchParams({ workout: key, ...(swapped ? { swaps: swapped } : {}) })}`);
  };

  /** Toutes les séances disponibles, programme intégré compris. */
  const allWorkouts = computed<ResolvedWorkout[]>(() => {
    const training = useTrainingStore();
    const base = training.phases.flatMap((p) =>
      p.workouts.map((w) => ({ key: `${BASE_PROGRAM_ID}/${w.id}`, programId: BASE_PROGRAM_ID, programName: p.name, workout: w })),
    );
    const mine = custom.value.flatMap((p) =>
      p.workouts.map((w) => ({ key: `${p.id}/${w.id}`, programId: p.id!, programName: p.name, workout: w })),
    );
    return [...mine, ...base];
  });

  const findWorkout = (programId: string, workoutId: string) =>
    allWorkouts.value.find((w) => w.key === `${programId}/${workoutId}`);
  const byKey = (key: string) => allWorkouts.value.find((w) => w.key === key);
  /** Nom à afficher pour une séance faite : celui enregistré, sinon celui du programme. */
  const logName = (log: Pick<WorkoutLog, 'workoutId' | 'workoutName'>) =>
    log.workoutName ?? byKey(log.workoutId)?.workout.name ?? i18n.global.t('calendar.session');
  const programNameOf = (workoutId: string) => byKey(workoutId)?.programName;

  /** Dernières séries enregistrées pour un exercice (séance la plus récente qui le contient). */
  function lastSets(exerciseId: string) {
    for (const log of logs.value) {
      const sets = log.sets.filter((s) => s.exerciseId === exerciseId);
      if (sets.length) return { date: log.date, sets: sets.sort((a, b) => a.setIndex - b.setIndex) };
    }
    return null;
  }

  /** Nombre de séances sur les 7 derniers jours. */
  const sessionsThisWeek = computed(() => {
    const since = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
    return new Set(logs.value.filter((l) => l.date >= since).map((l) => `${l.date}-${l.workoutId}`)).size;
  });

  return { custom, logs, load, save, adoptTemplate, remove, logWorkout, saveFeedback, recap, history, targets, allWorkouts, findWorkout, logName, programNameOf, lastSets, sessionsThisWeek };
});
