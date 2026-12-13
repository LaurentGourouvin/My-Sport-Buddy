<script setup lang="ts">
const links = [
  { to: '/', label: 'Accueil', icon: '⌂' },
  { to: '/programme', label: 'Programme', icon: '▦' },
  { to: '/exercices', label: 'Exercices', icon: '◎' },
  { to: '/nutrition', label: 'Nutrition', icon: '◐' },
  { to: '/progression', label: 'Progrès', icon: '↗' },
];
</script>

<template>
  <nav class="nav" aria-label="Navigation principale">
    <RouterLink to="/" class="brand">Reprise<span>.</span></RouterLink>
    <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="link" exact-active-class="active">
      <span class="icon" aria-hidden="true">{{ l.icon }}</span>
      <span class="label">{{ l.label }}</span>
    </RouterLink>
    <RouterLink to="/reglages" class="link settings" exact-active-class="active">
      <span class="icon" aria-hidden="true">⚙</span><span class="label">Réglages</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* Mobile : barre d'onglets en bas, accessible au pouce. */
.nav {
  position: fixed; inset: auto 0 0 0; z-index: 10;
  display: flex; justify-content: space-around;
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(10px);
  border-top: 1px solid var(--surface-2);
  padding: 0.35rem 0 calc(0.35rem + env(safe-area-inset-bottom));
}
.brand, .settings { display: none; }
.link {
  display: flex; flex-direction: column; align-items: center; gap: 0.1rem;
  min-width: 56px; padding: 0.25rem; color: var(--muted); text-decoration: none; font-size: 0.7rem;
}
.icon { font-size: 1.25rem; line-height: 1; }
.active { color: var(--accent); }

/* Desktop : barre en haut. */
@media (min-width: 768px) {
  .nav { inset: 0 0 auto 0; justify-content: flex-start; gap: 0.5rem; padding: 0.75rem 2rem; border-top: 0; border-bottom: 1px solid var(--surface-2); }
  .brand { display: block; font-weight: 800; font-size: 1.25rem; color: var(--text); text-decoration: none; margin-right: auto; }
  .brand span { color: var(--accent); }
  .settings { display: flex; }
  .link { flex-direction: row; font-size: 0.95rem; padding: 0.4rem 0.75rem; border-radius: 10px; }
  .link.active { background: var(--surface-2); }
  .icon { font-size: 1rem; }
}
</style>
