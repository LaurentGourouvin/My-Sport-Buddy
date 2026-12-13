<script setup lang="ts">
import { Info, Search, Undo2, X } from '@lucide/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useExerciseFilter } from '../composables/useExerciseFilter';
import type { Exercise } from '../services/types';
import { useTrainingStore } from '../stores/training';
import AlternativeList from './AlternativeList.vue';
import ExerciseOption from './ExerciseOption.vue';

/**
 * Feuille « Changer d'exercice » d'une séance : d'abord les alternatives de l'exercice prévu (mêmes muscles),
 * puis une recherche dans tout le catalogue. `pick` renvoie l'id choisi, ou null pour revenir à l'exercice prévu.
 */
const props = defineProps<{ planned: Exercise; current: string }>();
const emit = defineEmits<{ pick: [id: string | null]; close: [] }>();
const { t } = useI18n();
const training = useTrainingStore();
const dialog = ref<HTMLDialogElement | null>(null);
const swapped = computed(() => props.current !== props.planned.id);

/** Recherche libre : les mêmes muscles d'abord, puis le reste du catalogue. */
const { search, filtered } = useExerciseFilter(computed(() => training.exercises.filter((e) => e.id !== props.planned.id)), { includeSecondary: true });
const alternativeRank = (e: Exercise) => {
  const i = props.planned.alternatives.indexOf(e.id);
  return i === -1 ? props.planned.alternatives.length : i;
};
/** Hors alternatives : d'abord ceux qui partagent le plus de muscles principaux avec l'exercice prévu. */
const sharedPrimary = (e: Exercise) => e.primaryMuscles.filter((m) => props.planned.primaryMuscles.includes(m)).length;
const results = computed(() =>
  search.value.trim() ? filtered.value.toSorted((a, b) => alternativeRank(a) - alternativeRank(b) || sharedPrimary(b) - sharedPrimary(a)) : [],
);

function choose(id: string | null) {
  emit('pick', id === props.planned.id ? null : id);
  dialog.value?.close();
}

onMounted(async () => {
  await nextTick();
  dialog.value?.showModal();
  document.body.style.overflow = 'hidden';
});
onBeforeUnmount(() => (document.body.style.overflow = ''));
</script>

<template>
  <dialog ref="dialog" class="modal" :aria-label="t('alternatives.dialog')" @close="emit('close')" @click.self="dialog?.close()" @keydown.esc="dialog?.close()">
    <div class="sheet stack">
      <header class="top">
        <div>
          <p class="eyebrow">{{ t('alternatives.dialog') }}</p>
          <h2>{{ t('alternatives.swapTitle', { name: planned.name }) }}</h2>
        </div>
        <button class="icon-btn close" :aria-label="t('common.close')" @click="dialog?.close()"><X :size="18" /></button>
      </header>
      <p class="notice small"><Info :size="16" /> {{ t('alternatives.swapHint') }}</p>
      <button v-if="swapped" type="button" class="btn btn-ghost restore" @click="choose(null)">
        <Undo2 :size="16" /> {{ t('alternatives.restore') }}
      </button>
      <div class="search">
        <Search :size="18" />
        <input v-model="search" type="search" :placeholder="t('alternatives.searchPlaceholder')" :aria-label="t('alternatives.searchLabel')" />
      </div>
      <template v-if="search.trim()">
        <ul v-if="results.length" class="options">
          <li v-for="e in results" :key="e.id"><ExerciseOption :exercise="e" :selected="e.id === current" @pick="choose" /></li>
        </ul>
        <p v-else class="muted small">{{ t('exercises.none') }}</p>
      </template>
      <template v-else>
        <p class="eyebrow">{{ t('alternatives.sameMuscles') }}</p>
        <AlternativeList :exercise="planned" :selected="current" initial-gear="none" @pick="choose" />
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.modal { padding: 0; border: 0; background: transparent; color: var(--text); width: 100%; max-width: 560px; max-height: 100dvh; margin: auto; }
.modal::backdrop { background: rgb(0 0 0 / 0.65); backdrop-filter: blur(3px); }
.sheet { background: var(--bg); border: 1px solid var(--border); border-radius: 20px; padding: 1.1rem 1rem 1.4rem; height: 90dvh; overflow-y: auto; align-content: start; }
@media (max-width: 719px) { .modal { margin: auto 0 0; max-width: none; } .sheet { border-radius: 20px 20px 0 0; } }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
.top h2 { font-size: 1.15rem; line-height: 1.25; }
.close { flex: none; width: 38px; height: 38px; }
.restore { justify-self: start; }
.search { position: relative; }
.search svg { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.6rem; }
.options { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
</style>
