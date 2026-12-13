<script setup lang="ts">
import { Dumbbell, Salad, Timer, TrendingUp, Zap } from '@lucide/vue';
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
const features = [
  { icon: Dumbbell, text: 'Exercices sur machines, muscles ciblés et consignes' },
  { icon: Timer, text: 'Chrono de repos calé sur ton programme' },
  { icon: Salad, text: 'Plan nutrition prise de masse' },
  { icon: TrendingUp, text: 'Suivi du poids et des charges' },
];
</script>

<template>
  <section class="login">
    <div class="hero">
      <span class="logo"><Zap :size="28" :stroke-width="2.5" /></span>
      <p class="eyebrow">12 mois pour transformer ton corps</p>
      <h1>Reprise<span>.</span></h1>
      <p class="muted lead">Ton coach de salle : quoi faire, sur quelle machine, combien de temps de repos, et quoi manger.</p>
    </div>
    <ul class="features">
      <li v-for="f in features" :key="f.text"><component :is="f.icon" :size="18" /> {{ f.text }}</li>
    </ul>
    <div class="actions">
      <a class="btn btn-block" href="/api/auth/google">Se connecter avec Google</a>
      <a v-if="devLogin" class="btn btn-ghost btn-block" href="/api/auth/dev-login">Connexion de développement</a>
    </div>
    <p v-if="route.query.error === 'forbidden'" class="notice">
      Ce compte Google n'est pas autorisé. Les inscriptions sont fermées.
    </p>
  </section>
</template>

<style scoped>
.login { min-height: 88vh; max-width: 440px; margin: 0 auto; display: grid; align-content: center; gap: 2rem; }
.hero { display: grid; gap: 0.6rem; }
.logo { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 16px; background: var(--gradient); color: var(--on-accent); margin-bottom: 0.5rem; }
h1 { font-size: 4rem; }
h1 span { color: var(--accent); }
.lead { font-size: 1.05rem; }
.features { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.7rem; }
.features li { display: flex; gap: 0.7rem; align-items: center; }
.features svg { color: var(--accent); flex: none; }
.actions { display: grid; gap: 0.6rem; }
</style>
