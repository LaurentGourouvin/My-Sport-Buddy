<script setup lang="ts">
import { Activity, Cable, Dumbbell, HeartPulse, PersonStanding } from '@lucide/vue';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ category: string; size?: number }>(), { size: 18 });
const icon = computed(
  () =>
    ({ machine: Activity, poulie: Cable, 'poids libre': Dumbbell, 'poids du corps': PersonStanding, cardio: HeartPulse })[
      props.category
    ] ?? Dumbbell,
);
</script>

<template><component :is="icon" :size="size" /></template>
