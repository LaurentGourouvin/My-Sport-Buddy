<script setup lang="ts">
import { onMounted } from 'vue';
import { useBodyStore } from '../../stores/body';
import BodyCompareCard from './BodyCompareCard.vue';
import MeasurementsCard from './MeasurementsCard.vue';
import PhotosCard from './PhotosCard.vue';

/** Onglet Corps de Progrès : avant / après mensuel, photos de progression et mensurations. */
const store = useBodyStore();
onMounted(async () => {
  await store.load();
  await store.compare();
});
</script>

<template>
  <div v-if="store.loaded" class="body-panel">
    <BodyCompareCard />
    <PhotosCard />
    <MeasurementsCard />
  </div>
</template>

<style scoped>
.body-panel { display: grid; gap: 0.75rem; }
</style>
