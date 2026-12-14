<script setup lang="ts">
import { LoaderCircle, X } from '@lucide/vue';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { WorkoutRecap } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import WorkoutRecapView from './WorkoutRecapView.vue';

/** Carte plein écran avec le récap d'une séance passée. */
const props = defineProps<{ logId: string; programName?: string }>();
const emit = defineEmits<{ close: [] }>();
const programs = useProgramsStore();
const { t } = useI18n();
const recap = ref<WorkoutRecap | null>(null);
const error = ref('');
const dialog = ref<HTMLDialogElement | null>(null);

async function load() {
  recap.value = null;
  error.value = '';
  try {
    recap.value = await programs.recap(props.logId);
  } catch {
    error.value = t('recap.loadError');
  }
}
watch(() => props.logId, load);
onMounted(async () => {
  await nextTick();
  dialog.value?.showModal();
  document.body.style.overflow = 'hidden';
  await load();
});
onBeforeUnmount(() => (document.body.style.overflow = ''));
</script>

<template>
  <dialog ref="dialog" class="modal" :aria-label="t('recap.dialog')" @close="emit('close')" @click.self="dialog?.close()" @keydown.esc="dialog?.close()">
    <div class="sheet">
      <div class="bar"><button class="icon-btn close" :aria-label="t('common.close')" @click="dialog?.close()"><X :size="18" /></button></div>
      <WorkoutRecapView v-if="recap" :recap="recap" :program-name="programName" show-feedback animate editable @updated="recap = $event" />
      <p v-else-if="error" class="notice">{{ error }}</p>
      <p v-else class="loading muted"><LoaderCircle :size="22" class="spin" /> {{ t('recap.loading') }}</p>
    </div>
  </dialog>
</template>

<style scoped>
.modal { padding: 0; border: 0; background: transparent; color: var(--text); width: 100%; max-width: 720px; max-height: 100dvh; margin: auto; }
.modal::backdrop { background: rgb(0 0 0 / 0.65); backdrop-filter: blur(3px); }
.sheet { position: relative; background: var(--bg); border: 1px solid var(--border); border-radius: 20px; padding: 1.2rem 1rem 1.5rem; max-height: 92dvh; overflow-y: auto; }
@media (max-width: 719px) { .modal { margin: auto 0 0; max-width: none; } .sheet { border-radius: 20px 20px 0 0; max-height: 94dvh; } }
.bar { position: sticky; top: 0; z-index: 2; display: flex; justify-content: flex-end; height: 0; overflow: visible; }
.loading { display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 3rem 0; }
@media (prefers-reduced-motion: no-preference) { .spin { animation: spin 1s linear infinite; } }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
