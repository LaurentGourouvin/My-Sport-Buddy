<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';

const route = useRoute();
const devLogin = ref(false);
onMounted(async () => {
  try {
    devLogin.value = (await api<{ devLogin: boolean }>('/auth/options')).devLogin;
  } catch {
    devLogin.value = false;
  }
});
</script>

<template>
  <section class="login">
    <h1>Reprise<span>.</span></h1>
    <p class="muted">Ton coach de salle pour un an de progression.</p>
    <a class="btn" href="/api/auth/google">Se connecter avec Google</a>
    <a v-if="devLogin" class="btn btn-ghost" href="/api/auth/dev-login">Connexion de développement</a>
    <p v-if="route.query.error === 'forbidden'" class="notice err">
      Ce compte Google n'est pas autorisé. Les inscriptions sont fermées.
    </p>
  </section>
</template>

<style scoped>
.login { min-height: 80vh; display: grid; place-content: center; text-align: center; gap: 1rem; }
h1 { font-size: 3rem; }
h1 span { color: var(--accent); }
.err { text-align: left; }
</style>
