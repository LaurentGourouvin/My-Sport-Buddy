<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import createBodyHighlighter, { type BodyHighlighterInstance } from 'body-highlighter';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { toBodyParts } from '../services/muscles';
import { muscleList } from '../services/labels';

/**
 * Schéma anatomique face + dos. Muscles principaux en couleur pleine, secondaires atténués.
 * Rendu par `body-highlighter` (MIT).
 */
const props = withDefaults(defineProps<{ primary: string[]; secondary?: string[]; compact?: boolean }>(), {
  secondary: () => [],
  compact: false,
});

const { t } = useI18n();
const front = ref<HTMLElement>();
const back = ref<HTMLElement>();
const instances: BodyHighlighterInstance[] = [];

const options = () => ({
  data: [
    { name: 'secondaire', muscles: toBodyParts(props.secondary) as never[], frequency: 1 },
    { name: 'principal', muscles: toBodyParts(props.primary) as never[], frequency: 2 },
  ],
  // Couleurs réglables par design (--muscle-*, voir modern.css) ; par défaut celles du design Legacy, sombre.
  bodyColor: 'var(--muscle-body, var(--surface-2))',
  highlightedColors: ['var(--muscle-secondary, color-mix(in srgb, var(--accent) 45%, var(--surface-2)))', 'var(--muscle-primary, var(--accent))'],
  svgStyle: { overflow: 'visible' },
});

onMounted(() => {
  instances.push(createBodyHighlighter({ container: front.value, type: 'anterior', ...options() }));
  instances.push(createBodyHighlighter({ container: back.value, type: 'posterior', ...options() }));
});
watch(() => [props.primary, props.secondary], () => instances.forEach((i) => i.update(options())), { deep: true });
onBeforeUnmount(() => instances.forEach((i) => i.destroy()));
</script>

<template>
  <div class="map" :class="{ compact }">
    <p class="sr-only">{{ t('common.musclesWorked', { list: muscleList([...primary, ...secondary]) }) }}</p>
    <figure aria-hidden="true"><div ref="front" class="body" /><figcaption v-if="!compact">{{ t('common.front') }}</figcaption></figure>
    <figure aria-hidden="true"><div ref="back" class="body" /><figcaption v-if="!compact">{{ t('common.backSide') }}</figcaption></figure>
  </div>
</template>

<style scoped>
.map { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
figure { margin: 0; display: grid; justify-items: center; gap: 0.25rem; }
.body { width: 100%; max-width: 150px; aspect-ratio: 1 / 2; }
.compact .body { max-width: 44px; }
.compact { gap: 0.15rem; }
figcaption { font-size: 0.72rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
.body :deep(polygon) { stroke: var(--muscle-stroke, var(--bg)); stroke-width: 0.4; }
</style>
