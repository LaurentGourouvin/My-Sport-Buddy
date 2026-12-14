<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { FollowedProgram } from '../composables/useFollowedPrograms';
import { programOf, sessionLetter } from '../services/schedule';

/**
 * Choix des séances d'un jour, programme par programme : pas ce jour-là, dans l'ordre (rotation) ou une séance précise.
 * Sert à la semaine type comme à un jour précis du calendrier.
 */
const props = defineProps<{ programs: FollowedProgram[]; entries: string[]; disabled?: boolean; idPrefix: string }>();
const emit = defineEmits<{ change: [entries: string[]] }>();
const { t } = useI18n();

const valueOf = (programId: string) => props.entries.find((e) => programOf(e) === programId) ?? '';

function update(programId: string, value: string) {
  emit('change', props.programs.map((p) => (p.programId === programId ? value : valueOf(p.programId))).filter(Boolean));
}
</script>

<template>
  <div class="entries">
    <div v-for="(p, i) in programs" :key="p.programId" class="entry">
      <label v-if="programs.length > 1" :for="`${idPrefix}-${p.programId}`" class="entry-label">
        <span class="prog-badge" :class="`p${i}`">{{ i + 1 }}</span> {{ p.name }}
      </label>
      <select
        :id="`${idPrefix}-${p.programId}`" :aria-label="programs.length > 1 ? undefined : p.name"
        :value="valueOf(p.programId)" :disabled="disabled" @change="update(p.programId, ($event.target as HTMLSelectElement).value)"
      >
        <option value="">{{ t('calendar.notThisDay') }}</option>
        <option :value="p.programId">{{ t('calendar.inOrder') }}</option>
        <option v-for="(w, j) in p.workouts" :key="w.id" :value="`${p.programId}/${w.id}`">{{ sessionLetter(j) }} · {{ w.name }}</option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.entries { display: grid; gap: 0.45rem; min-width: 0; }
.entry { display: grid; gap: 0.2rem; min-width: 0; }
.entry-label { display: flex; align-items: center; gap: 0.35rem; margin: 0; font-size: 0.78rem; font-weight: 600; color: var(--muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
select { min-width: 0; width: 100%; }
</style>
