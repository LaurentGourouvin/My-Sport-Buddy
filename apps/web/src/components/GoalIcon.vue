<script setup lang="ts">
import { Bike, Dumbbell, Flame, Footprints, HeartPulse, PersonArmsSpread, Scale, Shield, Weight } from '@lucide/vue';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ goal: string; size?: number }>(), { size: 18 });
const icon = computed(
  () =>
    ({
      'prise de muscle': Dumbbell, force: Weight, 'perte de poids': Scale, 'remise en forme': HeartPulse,
      crossfit: Flame, course: Footprints, 'vélo': Bike, souplesse: PersonArmsSpread, abdos: Shield,
    })[props.goal] ?? Dumbbell,
);
</script>

<template><component :is="icon" :size="size" /></template>
