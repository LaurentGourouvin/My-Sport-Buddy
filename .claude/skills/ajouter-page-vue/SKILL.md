---
name: ajouter-page-vue
description: Créer une page Vue 3 responsive (mobile-first) qui utilise les thèmes de couleurs et les stores Pinia.
---
# Ajouter une page Vue

1. Créer `apps/web/src/views/<Nom>View.vue` avec `<script setup lang="ts">`.
2. Les appels HTTP passent par `src/services/` puis un store Pinia ; la vue ne fait pas de `fetch` direct.
3. Styles : `<style scoped>`, mobile-first (styles de base pour 360 px, puis `@media (min-width: 768px)`). Couleurs uniquement via `var(--bg)`, `var(--surface)`, `var(--text)`, `var(--muted)`, `var(--accent)`, `var(--accent-2)`.
4. En-tête de page : `<PageHeader eyebrow="…" title="…" />`. Icônes : `import { Nom } from '@lucide/vue'`.
5. Déclarer la route dans `src/router/index.ts` (`meta: { requiresAuth: true }` par défaut) et, si besoin, le lien dans `components/AppNav.vue`.
6. Vérifier : `npm run build -w apps/web`, puis affichage à 360 px et desktop.
