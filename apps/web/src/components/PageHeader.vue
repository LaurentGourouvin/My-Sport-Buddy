<script setup lang="ts">
import BackButton from './BackButton.vue';

/** `back` : chemin de repli du bouton Retour (affiché seulement si fourni). */
defineProps<{ eyebrow?: string; title: string; subtitle?: string; back?: string; backLabel?: string }>();
</script>

<template>
  <BackButton v-if="back" :fallback="back" :label="backLabel" />
  <header class="ph">
    <div>
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <p v-if="subtitle" class="muted sub">{{ subtitle }}</p>
    </div>
    <div class="actions"><slot /></div>
  </header>
</template>

<style scoped>
.ph { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; margin-bottom: 1.25rem; flex-wrap: wrap; }
.eyebrow { margin-bottom: 0.3rem; }
.sub { margin-top: 0.4rem; max-width: 60ch; }
.actions { display: flex; gap: 0.5rem; }
</style>
