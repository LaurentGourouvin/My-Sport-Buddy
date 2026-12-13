<script setup lang="ts">
import { ArrowLeft, ArrowRight, CalendarDays, Dumbbell, Flame, House, ListChecks, PartyPopper, Salad, Settings, Sparkles, TrendingUp, X } from '@lucide/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTrainingStore } from '../stores/training';

/**
 * Visite guidée : met en lumière chaque entrée du menu (attribut `data-tour` d'AppNav) avec une bulle d'explication.
 * Une étape sans cible visible (intro, séance, fin) s'affiche au centre de l'écran.
 */
const STEPS: { id: string; icon: Component }[] = [
  { id: 'intro', icon: Sparkles },
  { id: 'home', icon: House },
  { id: 'calendar', icon: CalendarDays },
  { id: 'programs', icon: ListChecks },
  { id: 'exercises', icon: Dumbbell },
  { id: 'session', icon: Flame },
  { id: 'nutrition', icon: Salad },
  { id: 'progress', icon: TrendingUp },
  { id: 'settings', icon: Settings },
  { id: 'end', icon: PartyPopper },
];
const PAD = 6;
const GAP = 14;

const { t } = useI18n();
const training = useTrainingStore();
const index = ref(0);
const rect = ref<DOMRect | null>(null);
const nextButton = ref<HTMLButtonElement | null>(null);
const step = computed(() => STEPS[index.value]);
const isLast = computed(() => index.value === STEPS.length - 1);

function measure() {
  // Une même cible peut exister deux fois (Réglages : menu latéral sur ordinateur, icône de l'accueil sur mobile) : on prend la visible.
  const rects = [...document.querySelectorAll<HTMLElement>(`[data-tour="${step.value.id}"]`)].map((el) => el.getBoundingClientRect());
  rect.value = rects.find((r) => r.width > 0 && r.height > 0) ?? null;
}

const spotlight = computed(() => rect.value && {
  top: `${rect.value.top - PAD}px`, left: `${rect.value.left - PAD}px`,
  width: `${rect.value.width + PAD * 2}px`, height: `${rect.value.height + PAD * 2}px`,
});
/** Bulle au-dessus d'une cible basse (barre mobile), à droite d'une cible à gauche (barre latérale), sinon dessous. */
const cardStyle = computed(() => {
  const r = rect.value;
  if (!r) return {};
  if (r.top > window.innerHeight / 2) return { bottom: `${window.innerHeight - r.top + GAP}px`, left: '50%', translate: '-50% 0' };
  if (r.right < window.innerWidth / 3) return { top: `${Math.max(GAP, r.top - 20)}px`, left: `${r.right + GAP + PAD}px` };
  return { top: `${r.bottom + GAP}px`, left: '50%', translate: '-50% 0' };
});

function go(delta: number) {
  index.value = Math.min(STEPS.length - 1, Math.max(0, index.value + delta));
}
const finish = () => training.saveProfile({ tourDoneAt: new Date().toISOString() });
const next = () => (isLast.value ? finish() : go(1));

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') finish();
  else if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft') go(-1);
}

watch(index, async () => {
  measure();
  await nextTick();
  nextButton.value?.focus();
});
onMounted(() => {
  measure();
  nextButton.value?.focus();
  window.addEventListener('resize', measure);
});
onBeforeUnmount(() => window.removeEventListener('resize', measure));
</script>

<template>
  <div class="tour" @keydown="onKey">
    <div class="backdrop" :class="{ dim: !spotlight }" />
    <div v-if="spotlight" class="spot" :style="spotlight" />
    <dialog open class="bubble" :class="{ centered: !spotlight }" :style="cardStyle" aria-labelledby="tour-title" aria-describedby="tour-text">
      <button class="close" :aria-label="t('tour.skip')" @click="finish"><X :size="18" /></button>
      <span class="ico"><component :is="step.icon" :size="22" /></span>
      <h2 id="tour-title">{{ t(`tour.${step.id}.title`) }}</h2>
      <p id="tour-text" class="muted">{{ t(`tour.${step.id}.text`) }}</p>
      <div class="foot">
        <span class="dots" aria-hidden="true"><i v-for="(s, i) in STEPS" :key="s.id" :class="{ on: i === index }" /></span>
        <span class="sr-only">{{ t('tour.stepOf', { n: index + 1, total: STEPS.length }) }}</span>
        <button v-if="index > 0" class="btn btn-ghost btn-sm" :aria-label="t('tour.prev')" @click="go(-1)"><ArrowLeft :size="16" /></button>
        <button ref="nextButton" class="btn btn-sm" @click="next">
          {{ isLast ? t('tour.finish') : t('tour.next') }} <ArrowRight v-if="!isLast" :size="16" />
        </button>
      </div>
      <button v-if="!isLast" class="skip" @click="finish">{{ t('tour.skip') }}</button>
    </dialog>
  </div>
</template>

<style scoped>
.tour { position: fixed; inset: 0; z-index: 100; }
.backdrop { position: absolute; inset: 0; }
.backdrop.dim { background: rgb(0 0 0 / 0.72); }
.spot { position: absolute; border-radius: 14px; box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.72), 0 0 0 2px var(--accent);
  transition: top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease; pointer-events: none; }
.bubble { position: absolute; margin: 0; width: min(340px, calc(100vw - 2rem)); padding: 1.2rem; display: grid; gap: 0.5rem;
  background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: var(--radius);
  box-shadow: 0 24px 50px -12px rgb(0 0 0 / 0.8); }
.bubble.centered { top: 50%; left: 50%; translate: -50% -50%; }
.close { position: absolute; top: 0.6rem; right: 0.6rem; border: 0; background: none; color: var(--muted); cursor: pointer; padding: 0.3rem; }
.ico { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--gradient); color: var(--on-accent); }
h2 { font-size: 1.3rem; }
.foot { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.4rem; }
.foot .btn { display: inline-flex; align-items: center; gap: 0.35rem; }
.dots { display: flex; gap: 4px; margin-right: auto; }
.dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--surface-2); }
.dots i.on { width: 16px; border-radius: 3px; background: var(--accent); }
.skip { justify-self: start; border: 0; background: none; color: var(--muted); font: inherit; font-size: 0.85rem; text-decoration: underline; cursor: pointer; padding: 0; }
@media (prefers-reduced-motion: reduce) { .spot { transition: none; } }
</style>
