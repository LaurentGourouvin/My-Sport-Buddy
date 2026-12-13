<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppNav from './components/AppNav.vue';
import GuidedTour from './components/GuidedTour.vue';
import RestTimer from './components/RestTimer.vue';
import { needsTour } from './services/tour';
import { useAuthStore } from './stores/auth';
import { useSessionStore } from './stores/session';
import { useThemeStore } from './stores/theme';
import { useTrainingStore } from './stores/training';

useThemeStore();
const auth = useAuthStore();
const session = useSessionStore();
const route = useRoute();
const training = useTrainingStore();
/** L'accueil (première connexion) s'affiche sans menu, pour rester concentré. */
const withNav = computed(() => !!auth.user && !route.meta.bare);
const showTour = computed(() => withNav.value && needsTour(training.profile) && route.name !== 'workout');
</script>

<template>
  <div :class="{ shell: withNav }">
    <AppNav v-if="withNav" />
    <main class="container">
      <RouterView />
    </main>
    <GuidedTour v-if="showTour" />
    <RestTimer v-if="auth.user" :raised="!!session.active && $route.name === 'workout'" />
  </div>
</template>

<style>
@media (min-width: 1024px) {
  .shell { padding-left: var(--sidebar-w); }
}
</style>
