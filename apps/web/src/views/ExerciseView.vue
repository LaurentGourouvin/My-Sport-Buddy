<script setup lang="ts">
import { ArrowLeftRight, CircleAlert, ListOrdered, PlayCircle, Target, Wrench } from '@lucide/vue';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import AlternativeList from '../components/AlternativeList.vue';
import BackButton from '../components/BackButton.vue';
import DisciplineIcon from '../components/DisciplineIcon.vue';
import MuscleMap from '../components/MuscleMap.vue';
import { enumLabel } from '../services/labels';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const router = useRouter();
const training = useTrainingStore();
const { t } = useI18n();
onMounted(() => training.loadCatalog());
const ex = computed(() => training.exerciseById(String(route.params.id)));
</script>

<template>
  <article v-if="ex">
    <BackButton fallback="/exercices" />
    <header class="head">
      <span class="eyebrow cat"><DisciplineIcon :discipline="ex.discipline" :size="14" /> {{ enumLabel('discipline', ex.discipline) }} · {{ enumLabel('category', ex.category) }}</span>
      <h1>{{ ex.name }}</h1>
      <p class="row muted"><Wrench :size="16" /> {{ ex.equipment }}</p>
    </header>

    <div class="layout">
      <section class="card muscles">
        <div class="card-title"><Target :size="18" /><h2>{{ t('exercises.muscles') }}</h2></div>
        <MuscleMap :primary="ex.primaryMuscles" :secondary="ex.secondaryMuscles" />
        <div class="legend">
          <div><span class="dot primary" /> {{ t('exercises.primary') }}</div>
          <div class="row wrap"><span v-for="m in ex.primaryMuscles" :key="m" class="chip chip-accent">{{ enumLabel('muscle', m) }}</span></div>
          <template v-if="ex.secondaryMuscles.length">
            <div><span class="dot secondary" /> {{ t('exercises.secondary') }}</div>
            <div class="row wrap"><span v-for="m in ex.secondaryMuscles" :key="m" class="chip">{{ enumLabel('muscle', m) }}</span></div>
          </template>
        </div>
      </section>

      <div class="stack">
        <div v-if="ex.video.youtubeId" class="video">
          <iframe
            :src="`https://www.youtube-nocookie.com/embed/${ex.video.youtubeId}`"
            :title="ex.video.title" loading="lazy" allowfullscreen
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          />
        </div>
        <a v-else :href="ex.video.searchUrl" target="_blank" rel="noopener" class="video-link">
          <PlayCircle :size="40" />
          <span><strong>{{ t('exercises.watchDemo') }}</strong><span class="muted small">{{ t('exercises.videoBy', { channel: ex.video.channel }) }}</span></span>
        </a>

        <section class="card">
          <div class="card-title"><ListOrdered :size="18" /><h2>{{ t('exercises.howTo') }}</h2></div>
          <ol class="steps"><li v-for="s in ex.instructions" :key="s">{{ s }}</li></ol>
        </section>
        <section class="card">
          <div class="card-title"><CircleAlert :size="18" /><h2>{{ t('exercises.mistakes') }}</h2></div>
          <ul class="mistakes"><li v-for="m in ex.commonMistakes" :key="m">{{ m }}</li></ul>
        </section>
        <section v-if="ex.alternatives.length" class="card">
          <div class="card-title"><ArrowLeftRight :size="18" /><h2>{{ t('alternatives.title') }}</h2></div>
          <p class="muted small alt-intro">{{ t('alternatives.subtitle') }}</p>
          <AlternativeList :key="ex.id" :exercise="ex" @pick="router.push(`/exercices/${$event}`)" />
        </section>
      </div>
    </div>
  </article>
</template>

<style scoped>
.head { display: grid; gap: 0.5rem; margin-bottom: 1.25rem; }
.cat { display: inline-flex; align-items: center; gap: 0.35rem; }
.layout { display: grid; gap: 1rem; }
@media (min-width: 900px) { .layout { grid-template-columns: 340px 1fr; align-items: start; } .muscles { position: sticky; top: 1.5rem; } }
.legend { display: grid; gap: 0.4rem; margin-top: 1rem; font-size: 0.85rem; color: var(--muted); }
.legend .row { gap: 0.3rem; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 0.3rem; }
.dot.primary { background: var(--accent); }
.dot.secondary { background: color-mix(in srgb, var(--accent) 45%, var(--surface-2)); }
.video { position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius); overflow: hidden; }
.video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.video-link {
  display: flex; align-items: center; gap: 1rem; padding: 1.1rem 1.25rem; border-radius: var(--radius); color: var(--text);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, var(--surface)), var(--surface));
  border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
}
.video-link svg { color: var(--accent-text); flex: none; }
.video-link > span { display: grid; }
.steps { counter-reset: step; list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
.steps li { counter-increment: step; display: grid; grid-template-columns: 30px 1fr; gap: 0.6rem; align-items: start; }
.steps li::before {
  content: counter(step); display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px;
  background: var(--gradient); color: var(--on-accent); font-family: var(--font-display); font-weight: 700;
}
.mistakes { padding-left: 1.1rem; margin: 0; display: grid; gap: 0.4rem; }
.mistakes li::marker { color: #f87171; }
.alt-intro { margin: -0.25rem 0 0.75rem; }
</style>
