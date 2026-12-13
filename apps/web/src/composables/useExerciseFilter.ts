import { computed, ref, type Ref } from 'vue';
import { enumLabel } from '../services/labels';
import type { Exercise, Gear } from '../services/types';

/** Recherche + filtres muscle / discipline / matériel, partagés par la bibliothèque et le sélecteur d'exercices. */
export function useExerciseFilter(exercises: Ref<Exercise[]>, options: { includeSecondary?: boolean } = {}) {
  const search = ref('');
  const muscle = ref('');
  const discipline = ref('');
  const gear = ref<Gear | ''>('');

  const muscles = computed(() =>
    [...new Set(exercises.value.flatMap((e) => e.primaryMuscles))].sort((a, b) => enumLabel('muscle', a).localeCompare(enumLabel('muscle', b))),
  );
  const filtered = computed(() => {
    const q = search.value.trim().toLowerCase();
    return exercises.value.filter(
      (e) =>
        (!discipline.value || e.discipline === discipline.value) &&
        (!gear.value || e.gear === gear.value) &&
        (!muscle.value || e.primaryMuscles.includes(muscle.value) || (!!options.includeSecondary && e.secondaryMuscles.includes(muscle.value))) &&
        (!q || `${e.name} ${e.equipment}`.toLowerCase().includes(q)),
    );
  });

  return { search, muscle, discipline, gear, muscles, filtered };
}
