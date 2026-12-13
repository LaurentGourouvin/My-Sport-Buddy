import { createRouter, createWebHistory } from 'vue-router';
import { pageTransitionsEnabled } from '../services/navigation';
import { useAuthStore } from '../stores/auth';
import { useTrainingStore } from '../stores/training';

export const router = createRouter({
  history: createWebHistory(),
  // Changement de page animé : App.vue remonte en haut une fois l'ancienne page sortie.
  scrollBehavior: (to, from) => (pageTransitionsEnabled() && to.name !== from.name ? false : { top: 0 }),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
    { path: '/', name: 'home', component: () => import('../views/DashboardView.vue') },
    { path: '/programme', name: 'programs', component: () => import('../views/ProgramView.vue') },
    { path: '/programme/nouveau', name: 'program-new', component: () => import('../views/ProgramEditorView.vue') },
    { path: '/programme/:id/modifier', name: 'program-edit', component: () => import('../views/ProgramEditorView.vue') },
    { path: '/seance/bilan', name: 'session-summary', component: () => import('../views/SessionSummaryView.vue') },
    { path: '/calendrier', name: 'calendar', component: () => import('../views/CalendarView.vue') },
    { path: '/seance/:programId/:workoutId', name: 'workout', component: () => import('../views/WorkoutView.vue') },
    { path: '/exercices', name: 'exercises', component: () => import('../views/ExercisesView.vue') },
    { path: '/exercices/:id', name: 'exercise', component: () => import('../views/ExerciseView.vue') },
    { path: '/nutrition', name: 'nutrition', component: () => import('../views/NutritionView.vue') },
    { path: '/nutrition/recettes', name: 'recipes', component: () => import('../views/RecipesView.vue') },
    { path: '/nutrition/recettes/nouvelle', name: 'recipe-new', component: () => import('../views/RecipeEditorView.vue') },
    { path: '/nutrition/recettes/idee/:ideaId', name: 'recipe-idea', component: () => import('../views/RecipeView.vue') },
    { path: '/nutrition/recettes/:id', name: 'recipe', component: () => import('../views/RecipeView.vue') },
    { path: '/nutrition/recettes/:id/modifier', name: 'recipe-edit', component: () => import('../views/RecipeEditorView.vue') },
    { path: '/progression', name: 'progress', component: () => import('../views/ProgressView.vue') },
    { path: '/bienvenue', name: 'welcome', component: () => import('../views/WelcomeView.vue'), meta: { bare: true } },
    { path: '/reglages', name: 'settings', component: () => import('../views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.checked) await auth.fetchMe();
  if (!to.meta.public && !auth.user) return { name: 'login' };
  if (to.name === 'login' && auth.user) return { name: 'home' };
  // Première connexion : on complète le profil avant tout le reste.
  if (auth.user && !to.meta.public && to.name !== 'welcome' && !(await useTrainingStore().loadProfile()).onboardedAt) {
    return { name: 'welcome' };
  }
});
