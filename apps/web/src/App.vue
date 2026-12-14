<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppNav from './components/AppNav.vue';
import GuidedTour from './components/GuidedTour.vue';
import RestTimer from './components/RestTimer.vue';
import { pageTransition, reducedMotion, type PageTransition } from './services/navigation';
import { needsTour } from './services/tour';
import { useAuthStore } from './stores/auth';
import { useSessionStore } from './stores/session';
import { useThemeStore } from './stores/theme';
import { useTrainingStore } from './stores/training';

const theme = useThemeStore();
const auth = useAuthStore();
const session = useSessionStore();
const route = useRoute();
const training = useTrainingStore();
/** L'accueil (première connexion) s'affiche sans menu, pour rester concentré. */
const withNav = computed(() => !!auth.user && !route.meta.bare);
const showTour = computed(() => withNav.value && needsTour(training.profile) && route.name !== 'workout');
/** Séance lancée et affichée : plein écran, sans menu (on la quitte par son propre bouton). */
const focus = computed(() => route.name === 'workout' && session.isActive(`${String(route.params.programId)}/${String(route.params.workoutId)}`));

/** Design Moderne : animation entre les pages, dans le sens de la navigation (aucune si moins d'animations est demandé). */
const reduceMotion = ref(reducedMotion.matches);
reducedMotion.addEventListener('change', (e) => (reduceMotion.value = e.matches));
const animated = computed(() => theme.design === 'modern' && !reduceMotion.value);
const transition = ref<PageTransition>('page-fade');
useRouter().afterEach((to, from) => {
  transition.value = pageTransition(from.path, to.path);
});
/** Le routeur ne remonte pas en haut en Moderne : on attend que l'ancienne page soit sortie (pas de saut visible). */
function scrollToTop(): void {
  window.scrollTo({ top: 0 });
}
</script>

<template>
  <div :class="{ shell: withNav, focus }">
    <AppNav v-if="withNav && !focus" />
    <main class="container">
      <RouterView v-slot="{ Component, route: current }">
        <Transition v-if="animated" :name="transition" mode="out-in" @after-leave="scrollToTop">
          <!-- Clé = nom de route : comme avant, la même page avec un autre paramètre garde son composant. -->
          <div :key="String(current.name ?? current.path)" class="page"><component :is="Component" /></div>
        </Transition>
        <component :is="Component" v-else />
      </RouterView>
    </main>
    <GuidedTour v-if="showTour" />
    <RestTimer v-if="auth.user" :raised="focus" />
  </div>
</template>

<style>
/* Séance en plein écran : plus de menu, donc plus de place à lui réserver. */
.focus { --nav-h: 0px; --sidebar-w: 0px; --topbar-h: 0px; }
@media (min-width: 1024px) {
  .shell { padding-left: var(--sidebar-w); }
}
</style>
