import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
    { path: '/', name: 'home', component: () => import('../views/DashboardView.vue') },
    { path: '/programme', name: 'program', component: () => import('../views/ProgramView.vue') },
    { path: '/seance/:id', name: 'workout', component: () => import('../views/WorkoutView.vue') },
    { path: '/exercices', name: 'exercises', component: () => import('../views/ExercisesView.vue') },
    { path: '/exercices/:id', name: 'exercise', component: () => import('../views/ExerciseView.vue') },
    { path: '/nutrition', name: 'nutrition', component: () => import('../views/NutritionView.vue') },
    { path: '/progression', name: 'progress', component: () => import('../views/ProgressView.vue') },
    { path: '/reglages', name: 'settings', component: () => import('../views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.checked) await auth.fetchMe();
  if (!to.meta.public && !auth.user) return { name: 'login' };
  if (to.name === 'login' && auth.user) return { name: 'home' };
});
