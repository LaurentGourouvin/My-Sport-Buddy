<script setup lang="ts">
import { Bike, Dumbbell, Flame, Footprints, HeartPulse, PersonArmsSpread } from '@lucide/vue';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ discipline: string; size?: number }>(), { size: 18 });
const icon = computed(
  () => ({ musculation: Dumbbell, crossfit: Flame, course: Footprints, 'vélo': Bike, cardio: HeartPulse, 'étirement': PersonArmsSpread })[props.discipline] ?? Dumbbell,
);
</script>

<template><component :is="icon" :size="size" /></template>
