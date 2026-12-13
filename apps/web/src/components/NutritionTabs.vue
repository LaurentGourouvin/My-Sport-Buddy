<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { BookOpen, Target } from '@lucide/vue';
const { t } = useI18n();
</script>

<template>
  <nav class="tabs" :aria-label="t('nutritionTabs.label')">
    <RouterLink to="/nutrition" class="tab" :class="{ on: $route.path === '/nutrition' }"><Target :size="16" /> {{ t('nutritionTabs.goals') }}</RouterLink>
    <RouterLink to="/nutrition/recettes" class="tab" :class="{ on: $route.path.startsWith('/nutrition/recettes') }">
      <BookOpen :size="16" /> {{ t('nutritionTabs.recipes') }}
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.35rem; padding: 0.3rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 1rem; }
@media (min-width: 720px) { .tabs { width: 360px; } }
.tab {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: 42px; border-radius: 10px;
  color: var(--muted); font-weight: 600; font-size: 0.9rem;
}
.tab.on { background: var(--surface-2); color: var(--text); }
.tab.on svg { color: var(--accent-text); }
</style>
