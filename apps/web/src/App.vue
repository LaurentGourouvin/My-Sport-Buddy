<script setup lang="ts">
import AppNav from './components/AppNav.vue';
import RestTimer from './components/RestTimer.vue';
import { useAuthStore } from './stores/auth';
import { useThemeStore } from './stores/theme';

useThemeStore();
const auth = useAuthStore();
</script>

<template>
  <div :class="{ shell: auth.user }">
    <AppNav v-if="auth.user" />
    <main class="container">
      <RouterView />
    </main>
    <RestTimer v-if="auth.user" />
  </div>
</template>

<style>
@media (min-width: 1024px) {
  .shell { padding-left: var(--sidebar-w); }
}
</style>
