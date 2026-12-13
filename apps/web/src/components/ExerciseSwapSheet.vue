<script setup lang="ts">
import { Info, Undo2, X } from '@lucide/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Exercise } from '../services/types';
import AlternativeList from './AlternativeList.vue';

/**
 * Feuille « Changer d'exercice » d'une séance : alternatives de l'exercice prévu.
 * `pick` renvoie l'id choisi, ou null pour revenir à l'exercice prévu.
 */
const props = defineProps<{ planned: Exercise; current: string }>();
const emit = defineEmits<{ pick: [id: string | null]; close: [] }>();
const { t } = useI18n();
const dialog = ref<HTMLDialogElement | null>(null);
const swapped = computed(() => props.current !== props.planned.id);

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
      <AlternativeList :exercise="planned" :selected="current" initial-gear="none" @pick="choose" />
    </div>
  </dialog>
</template>

<style scoped>
.modal { padding: 0; border: 0; background: transparent; color: var(--text); width: 100%; max-width: 560px; max-height: 100dvh; margin: auto; }
.modal::backdrop { background: rgb(0 0 0 / 0.65); backdrop-filter: blur(3px); }
.sheet { background: var(--bg); border: 1px solid var(--border); border-radius: 20px; padding: 1.1rem 1rem 1.4rem; max-height: 90dvh; overflow-y: auto; }
@media (max-width: 719px) { .modal { margin: auto 0 0; max-width: none; } .sheet { border-radius: 20px 20px 0 0; } }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
.top h2 { font-size: 1.15rem; line-height: 1.25; }
.close { flex: none; width: 38px; height: 38px; }
.restore { justify-self: start; }
</style>
