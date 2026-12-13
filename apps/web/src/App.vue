<script setup lang="ts">
import AppNav from './components/AppNav.vue';
import { useAuthStore } from './stores/auth';
import { useThemeStore } from './stores/theme';

useThemeStore();
const auth = useAuthStore();
</script>

<template>
  <AppNav v-if="auth.user" />
  <main class="container">
    <RouterView />
  </main>
</template>
