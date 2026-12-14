<script setup lang="ts">
import ProgramMilestoneCard from './ProgramMilestoneCard.vue';
import { useFollowedPrograms } from '../composables/useFollowedPrograms';

/** Rappels de fin pour chacun des programmes suivis. */
defineProps<{ always?: boolean }>();
const { followed } = useFollowedPrograms();
</script>

<template>
  <ProgramMilestoneCard v-for="p in followed" :key="p.programId" :program="p" :always="always" />
</template>
