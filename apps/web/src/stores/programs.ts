import { defineStore } from 'pinia';
import { computed, ref, toRaw } from 'vue';
import { i18n } from '../i18n';
import { api } from '../services/api';
import { MAX_FOLLOWED } from '../services/schedule';
import type { CustomProgram, ExerciseTarget, HistoryPage, ProgramTemplate, ResolvedWorkout, SetLog, WorkoutLog, WorkoutRecap } from '../services/types';
import { useTrainingStore } from './training';

/** Plan intégré sur 12 mois en salle, et sa version aux élastiques (mêmes ids que l'API). */
export const BASE_PROGRAM_ID = 'base';
export const BANDS_PLAN_ID = 'base-elastiques';
export const BUILT_IN_PLAN_IDS: readonly string[] = [BASE_PROGRAM_ID, BANDS_PLAN_ID];
export const isBuiltInPlan = (id: string) => BUILT_IN_PLAN_IDS.includes(id);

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

  /**
   * Suit un programme en plus des autres (3 au plus). `main` : il devient le programme principal.
   * Tant qu'on ne suit que le plan 12 mois (choix par défaut), un programme perso le remplace, comme avant le suivi en parallèle.
   * Renvoie false s'il n'y a plus de place.
   */
  async function follow(id: string, main = false): Promise<boolean> {
    const training = useTrainingStore();
    const current = training.profile?.programIds ?? [];
    if (current.includes(id) && !main) return true;
    const others = current.filter((x) => x !== id);
    const replacesDefault = id !== BASE_PROGRAM_ID && others.length === 1 && others[0] === BASE_PROGRAM_ID;
    if (replacesDefault) others.length = 0;
    if (!main && others.length >= MAX_FOLLOWED) return false;
    const programIds = main ? [id, ...others].slice(0, MAX_FOLLOWED) : [...others, id];
    await training.saveProfile({ programIds });
    return true;
  }

  async function unfollow(id: string) {
    const training = useTrainingStore();
    await training.saveProfile({ programIds: (training.profile?.programIds ?? []).filter((x) => x !== id) });
  }

  /** Copie un modèle du catalogue dans « Mes programmes » et le suit. Renvoie false s'il est copié sans être suivi (déjà 3). */
  async function adoptTemplate(tpl: ProgramTemplate, main = false): Promise<boolean> {
    const saved = await save({
      name: tpl.name, description: tpl.summary, workouts: structuredClone(toRaw(tpl).workouts), durationWeeks: tpl.durationWeeks,
    });
    return follow(saved.id!, main);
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

  /** Corrige les charges / reps d'une séance faite ; renvoie le récap recalculé. */
  async function editSets(id: string, sets: Pick<SetLog, 'exerciseId' | 'setIndex' | 'reps' | 'weightKg'>[]): Promise<WorkoutRecap> {
    const result = await api<WorkoutRecap>(`/workouts/${id}/sets`, { method: 'PATCH', body: JSON.stringify({ sets }) });
    logs.value = await api<WorkoutLog[]>('/workouts');
    return result;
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

  /** Toutes les séances disponibles, plans intégrés compris. */
  const allWorkouts = computed<ResolvedWorkout[]>(() => {
    const training = useTrainingStore();
    const base = training.phases.flatMap((p) =>
      p.workouts.map((w) => ({ key: `${p.planId}/${w.id}`, programId: p.planId, programName: p.name, workout: w })),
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

  return { custom, logs, load, save, follow, unfollow, adoptTemplate, remove, logWorkout, saveFeedback, editSets, recap, history, targets, allWorkouts, findWorkout, logName, programNameOf, lastSets, sessionsThisWeek };
});
