<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useTrainingStore } from '../stores/training';

const route = useRoute();
const t = useTrainingStore();
onMounted(() => t.loadCatalog());
const ex = computed(() => t.exerciseById(String(route.params.id)));
</script>

<template>
  <article v-if="ex">
    <RouterLink to="/exercices" class="muted">← Exercices</RouterLink>
    <h1>{{ ex.name }}</h1>
    <p class="muted">{{ ex.equipment }}</p>

    <div v-if="ex.video.youtubeId" class="video">
      <iframe
        :src="`https://www.youtube-nocookie.com/embed/${ex.video.youtubeId}`"
        :title="ex.video.title" loading="lazy" allowfullscreen
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
      />
    </div>
    <a v-else :href="ex.video.searchUrl" target="_blank" rel="noopener" class="btn video-link">
      ▶ Vidéo de démonstration ({{ ex.video.channel }})
    </a>

    <div class="grid grid-2 body">
      <section class="card">
        <h2>Muscles travaillés</h2>
        <p><span v-for="m in ex.primaryMuscles" :key="m" class="chip chip-accent">{{ m }}</span></p>
        <p v-if="ex.secondaryMuscles.length" class="muted">Secondaires :
          <span v-for="m in ex.secondaryMuscles" :key="m" class="chip">{{ m }}</span>
        </p>
      </section>
      <section class="card">
        <h2>Comment faire</h2>
        <ol><li v-for="s in ex.instructions" :key="s">{{ s }}</li></ol>
      </section>
      <section class="card">
        <h2>Erreurs fréquentes</h2>
        <ul><li v-for="m in ex.commonMistakes" :key="m">{{ m }}</li></ul>
      </section>
    </div>
  </article>
</template>

<style scoped>
.video { position: relative; aspect-ratio: 16 / 9; border-radius: 16px; overflow: hidden; margin: 1rem 0; }
.video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.video-link { width: 100%; margin: 1rem 0; }
@media (min-width: 768px) { .video-link { width: auto; } }
.body { margin-top: 0.5rem; }
ol, ul { padding-left: 1.2rem; margin: 0; }
li { margin-bottom: 0.35rem; }
</style>
