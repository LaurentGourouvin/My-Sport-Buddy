<script setup lang="ts">
import AppNav from './components/AppNav.vue';
import RestTimer from './components/RestTimer.vue';
import { useAuthStore } from './stores/auth';
import { useSessionStore } from './stores/session';
import { useThemeStore } from './stores/theme';

useThemeStore();
const auth = useAuthStore();
const session = useSessionStore();
</script>

<template>
  <div :class="{ shell: auth.user }">
    <AppNav v-if="auth.user" />
    <main class="container">
      <RouterView />
    </main>
    <RestTimer v-if="auth.user" :raised="!!session.active && $route.name === 'workout'" />
  </div>
</template>

<style>
@media (min-width: 1024px) {
  .shell { padding-left: var(--sidebar-w); }
}
</style>
