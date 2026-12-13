<script setup lang="ts">
import type { Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarDays, Dumbbell, House, ListChecks, Settings, Salad, TrendingUp, Zap } from '@lucide/vue';
import { isNavActive, NAV_LINKS, type NavId } from '../services/navigation';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const { t } = useI18n();
const icons: Record<NavId, Component> = {
  home: House, calendar: CalendarDays, programs: ListChecks, exercises: Dumbbell, nutrition: Salad, progress: TrendingUp, settings: Settings,
};
/** Réglages a sa place à part (en bas de la barre latérale, avec l'avatar). */
const links = NAV_LINKS.filter((l) => l.id !== 'settings').map((l) => ({ ...l, icon: icons[l.id] }));
</script>

<template>
  <nav class="nav" :aria-label="t('nav.main')">
    <RouterLink to="/" class="brand">
      <span class="logo"><Zap :size="18" :stroke-width="2.5" /></span>
      <span>Reprise</span>
    </RouterLink>
    <RouterLink
      v-for="l in links"
      :key="l.to"
      :to="l.to"
      class="link"
      :data-tour="l.id"
      :class="{ active: isNavActive(l.to, $route.path) }"
    >
      <component :is="l.icon" :size="22" :stroke-width="2" class="nav-icon" />
      <span>{{ t(`nav.${l.id}`) }}</span>
    </RouterLink>
    <div class="spacer" />
    <RouterLink to="/reglages" data-tour="settings" class="link settings" :class="{ active: $route.path === '/reglages' }">
      <img v-if="auth.user?.picture" :src="auth.user.picture" alt="" class="avatar" referrerpolicy="no-referrer" />
      <Settings v-else :size="22" />
      <span>{{ t('nav.settings') }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* Mobile : barre d'onglets en bas, à portée de pouce. */
.nav {
  position: fixed; inset: auto 0 0 0; z-index: 20; height: calc(var(--nav-h) + env(safe-area-inset-bottom));
  display: flex; justify-content: space-around; align-items: flex-start;
  padding: 0.5rem 0.25rem env(safe-area-inset-bottom);
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  backdrop-filter: blur(14px);
  border-top: 1px solid var(--border);
}
.brand, .spacer, .link.settings { display: none; }
.link {
  display: flex; flex-direction: column; align-items: center; gap: 0.2rem; flex: 1;
  color: var(--muted); font-size: 0.68rem; font-weight: 600; padding: 0.25rem 0;
}
.link.active { color: var(--accent-text); }

/* Desktop : barre latérale. */
@media (min-width: 1024px) {
  .nav {
    inset: 0 auto 0 0; width: var(--sidebar-w); height: 100vh; flex-direction: column; justify-content: flex-start;
    gap: 0.25rem; padding: 1.5rem 1rem; border-top: 0; border-right: 1px solid var(--border);
  }
  .brand {
    display: flex; align-items: center; gap: 0.6rem; margin: 0 0.5rem 2rem;
    font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; text-transform: uppercase; color: var(--text);
  }
  .logo { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: var(--gradient); color: var(--on-accent); }
  .spacer { display: block; flex: 1; }
  .link.settings { display: flex; }
  .link {
    flex: none; flex-direction: row; gap: 0.75rem; width: 100%; padding: 0.7rem 0.85rem; border-radius: 12px;
    font-size: 0.95rem; font-weight: 500;
  }
  .link:hover { background: var(--surface-2); color: var(--text); }
  .link.active { background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent-text); }
}
.avatar { width: 22px; height: 22px; border-radius: 50%; }
</style>
