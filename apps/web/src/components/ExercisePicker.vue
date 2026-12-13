<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Check, Plus, Search, X } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { DISCIPLINES } from '../services/catalog';
import { useExerciseFilter } from '../composables/useExerciseFilter';
import { enumLabel, muscleList } from '../services/labels';
import type { Exercise } from '../services/types';
import DisciplineIcon from './DisciplineIcon.vue';
import MuscleMap from './MuscleMap.vue';

/** Sélecteur d'exercices : reste ouvert pour en ajouter plusieurs d'affilée. */
const props = defineProps<{ exercises: Exercise[]; target: string; alreadyIn: string[] }>();
const emit = defineEmits<{ pick: [exercise: Exercise]; close: [] }>();

const { t } = useI18n();
const { search, muscle, discipline, muscles, filtered } = useExerciseFilter(computed(() => props.exercises));
const added = ref<string[]>([]);
const dialog = ref<HTMLDialogElement | null>(null);
onMounted(() => dialog.value?.showModal());
const isIn = (id: string) => added.value.includes(id) || props.alreadyIn.includes(id);

function pick(e: Exercise) {
  emit('pick', e);
  added.value.push(e.id);
}
</script>

<template>
  <dialog ref="dialog" class="sheet" :aria-label="t('picker.dialog')" @close="emit('close')" @click.self="dialog?.close()" @keydown.esc="dialog?.close()">
      <header class="row between">
        <div>
          <p class="eyebrow">{{ t('picker.addTo', { name: target }) }}</p>
          <h2>{{ t('picker.title') }}</h2>
        </div>
        <button class="icon-btn" :aria-label="t('common.close')" @click="dialog?.close()"><X :size="18" /></button>
      </header>
      <p class="muted small">{{ t('picker.hint') }}</p>
      <div class="filters">
        <div class="search">
          <Search :size="18" />
          <input v-model="search" type="search" :placeholder="t('picker.searchPlaceholder')" :aria-label="t('common.search')" />
        </div>
        <select v-model="muscle" :aria-label="t('picker.muscle')">
          <option value="">{{ t('picker.allMuscles') }}</option>
          <option v-for="m in muscles" :key="m" :value="m">{{ enumLabel('muscle', m) }}</option>
        </select>
      </div>
      <div class="row chips">
        <button class="chip" :class="{ on: !discipline }" @click="discipline = ''">{{ t('picker.all') }}</button>
        <button v-for="d in DISCIPLINES" :key="d" class="chip" :class="{ on: discipline === d }" @click="discipline = d">
          <DisciplineIcon :discipline="d" :size="14" /> {{ enumLabel('discipline', d) }}
        </button>
      </div>
      <ul class="list">
        <li v-for="e in filtered" :key="e.id">
          <button class="item" :class="{ in: isIn(e.id) }" @click="pick(e)">
            <MuscleMap :primary="e.primaryMuscles" :secondary="e.secondaryMuscles" compact class="thumb" />
            <span class="txt">
              <strong>{{ e.name }}</strong>
              <span class="muted small">{{ muscleList(e.primaryMuscles) }}</span>
            </span>
            <span class="add" :aria-label="t(isIn(e.id) ? 'picker.alreadyIn' : 'picker.add')">
              <Check v-if="isIn(e.id)" :size="18" /><Plus v-else :size="18" />
            </span>
          </button>
        </li>
      </ul>
      <button class="btn btn-block" @click="dialog?.close()">
        {{ t('picker.done') }}<template v-if="added.length"> · {{ t('picker.added', added.length) }}</template>
      </button>
  </dialog>
</template>

<style scoped>
.sheet::backdrop { background: rgb(0 0 0 / 0.65); }
.sheet {
  margin: auto 0 0; width: 100%; max-width: none; max-height: none; color: var(--text);
  background: var(--surface); border-top-left-radius: 22px; border-top-right-radius: 22px; border: 1px solid var(--border);
  height: 92vh; display: grid; grid-template-rows: auto auto auto auto 1fr auto; gap: 0.7rem; padding: 1rem 1rem calc(1rem + env(safe-area-inset-bottom));
}
@media (min-width: 720px) {
  .sheet { margin: auto; width: 640px; border-radius: 22px; height: 85vh; }
}
.filters { display: grid; grid-template-columns: 1.4fr 1fr; gap: 0.5rem; }
.search { position: relative; }
.search svg { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: var(--muted); }
.search input { padding-left: 2.5rem; }
.chips { gap: 0.35rem; overflow-x: auto; padding-bottom: 0.2rem; scrollbar-width: none; }
.chips .chip { white-space: nowrap; min-height: 34px; }
.list { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: grid; gap: 0.4rem; align-content: start; }
.item {
  width: 100%; display: flex; align-items: center; gap: 0.75rem; text-align: left; font: inherit; color: inherit;
  background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 0.5rem 0.75rem; cursor: pointer;
}
.item:hover { border-color: var(--accent); }
.item.in { border-color: color-mix(in srgb, var(--accent) 50%, var(--border)); }
.thumb { width: 56px; flex: none; }
.txt { flex: 1; display: grid; min-width: 0; }
.add { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--surface-2); color: var(--accent-text); flex: none; }
.item.in .add { background: var(--gradient); color: var(--on-accent); }
</style>
