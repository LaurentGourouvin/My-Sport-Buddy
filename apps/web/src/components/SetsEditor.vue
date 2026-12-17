<script setup lang="ts">
import DecimalInput from './DecimalInput.vue';
import { Check, X } from '@lucide/vue';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { isEnduranceDiscipline, isStretchDiscipline } from '../services/catalog';
import type { SetLog, WorkoutRecap } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useTrainingStore } from '../stores/training';

/**
 * Correction après coup des séries d'une séance faite : charge (ou résistance de l'élastique) et reps.
 * Les étirements et le cardio (sans charge ni reps à corriger) ne sont pas proposés.
 */
const props = defineProps<{ logId: string; sets: SetLog[] }>();
const emit = defineEmits<{ saved: [recap: WorkoutRecap]; cancel: [] }>();
const { t } = useI18n();
const programs = useProgramsStore();
const training = useTrainingStore();

/** Champ vide : null au départ, '' une fois effacé (v-model.number). */
type Field = number | '' | null;
interface Row { exerciseId: string; setIndex: number; weightKg: number | null; reps: Field }

const editable = (exerciseId: string) => {
  const discipline = training.exerciseById(exerciseId)?.discipline;
  return !isStretchDiscipline(discipline) && !isEnduranceDiscipline(discipline);
};

/** Brouillon par exercice, dans l'ordre de la séance. */
function rowsByExercise(): { exerciseId: string; rows: Row[] }[] {
  const groups = new Map<string, Row[]>();
  for (const s of props.sets.toSorted((a, b) => a.setIndex - b.setIndex)) {
    if (!editable(s.exerciseId)) continue;
    const row: Row = { exerciseId: s.exerciseId, setIndex: s.setIndex, weightKg: s.weightKg || null, reps: s.reps };
    groups.set(s.exerciseId, [...(groups.get(s.exerciseId) ?? []), row]);
  }
  return [...groups].map(([exerciseId, rows]) => ({ exerciseId, rows }));
}
const draft = reactive(rowsByExercise());

const isBand = (id: string) => training.exerciseById(id)?.category === 'élastique';
/** Au poids du corps sans lest, pas de colonne kg (comme pendant la séance). */
const showLoad = (id: string) => training.exerciseById(id)?.category !== 'poids du corps' || props.sets.some((s) => s.exerciseId === id && s.weightKg > 0);
const loadLabel = (id: string) => t(isBand(id) ? 'workout.band' : 'workout.kg');
const name = (id: string) => training.exerciseById(id)?.name ?? id;
const num = (v: Field) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

const saving = ref(false);
const error = ref('');
const empty = computed(() => !draft.length);

async function save() {
  saving.value = true;
  error.value = '';
  try {
    const edits = draft.flatMap((e) => e.rows).map((r) => ({ exerciseId: r.exerciseId, setIndex: r.setIndex, weightKg: num(r.weightKg), reps: Math.round(num(r.reps)) }));
    emit('saved', await programs.editSets(props.logId, edits));
  } catch {
    error.value = t('recap.saveError');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="editor">
    <p class="small muted">{{ t('recap.editHint') }}</p>
    <p v-if="empty" class="notice small">{{ t('recap.empty') }}</p>
    <fieldset v-for="e in draft" :key="e.exerciseId" class="exo">
      <legend>{{ name(e.exerciseId) }}</legend>
      <div class="set-head" :class="{ bw: !showLoad(e.exerciseId) }">
        <span>{{ t('workout.set') }}</span><span v-if="showLoad(e.exerciseId)">{{ loadLabel(e.exerciseId) }}</span><span>{{ t('workout.reps') }}</span>
      </div>
      <div v-for="r in e.rows" :key="r.setIndex" class="set" :class="{ bw: !showLoad(e.exerciseId) }">
        <span class="idx">{{ r.setIndex + 1 }}</span>
        <DecimalInput
          v-if="showLoad(e.exerciseId)" v-model="r.weightKg" placeholder="—"
          :aria-label="t(isBand(e.exerciseId) ? 'workout.bandKg' : 'workout.loadKg')"
        />
        <input v-model.number="r.reps" type="number" inputmode="numeric" min="0" :aria-label="t('workout.repsAria')" />
      </div>
    </fieldset>
    <p v-if="error" class="notice small" role="alert">{{ error }}</p>
    <div class="row actions">
      <button class="btn btn-ghost" type="button" :disabled="saving" @click="emit('cancel')"><X :size="16" /> {{ t('common.cancel') }}</button>
      <button class="btn" type="button" :disabled="saving || empty" @click="save"><Check :size="16" /> {{ t('common.save') }}</button>
    </div>
  </div>
</template>

<style scoped>
.editor { display: grid; gap: 0.8rem; }
.exo { display: grid; gap: 0.4rem; margin: 0; padding: 0.6rem 0.8rem 0.8rem; border: 0; border-radius: 12px; background: var(--bg); }
.exo legend { float: left; width: 100%; padding: 0; margin-bottom: 0.2rem; font-weight: 600; }
.set-head, .set { display: grid; grid-template-columns: 2.2rem 1fr 1fr; gap: 0.45rem; align-items: center; }
.set-head.bw, .set.bw { grid-template-columns: 2.2rem 1fr; }
.set-head { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; }
.idx { display: grid; place-items: center; height: 36px; border-radius: 10px; background: var(--surface-2); font-weight: 700; }
.set input { text-align: center; font-weight: 700; }
.actions { justify-content: flex-end; gap: 0.5rem; }
</style>
