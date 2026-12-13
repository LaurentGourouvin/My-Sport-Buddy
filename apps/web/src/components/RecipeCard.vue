<script setup lang="ts">
import { Clock, Users } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import MacroSummary from './MacroSummary.vue';
import { categoryLabel, categoryOf, type Recipe } from '../services/recipes';

/** Carte d'une recette (perso ou idée) dans la liste. */
defineProps<{ recipe: Recipe; to: string; idea?: boolean }>();
const { t } = useI18n();
</script>

<template>
  <RouterLink :to="to" class="card recipe" :class="{ idea }">
    <div class="row between">
      <span class="chip" :class="{ 'chip-accent': !idea }">
        <component :is="categoryOf(recipe.category).icon" :size="14" /> {{ categoryLabel(recipe.category) }}
      </span>
      <span class="muted small row meta">
        <template v-if="recipe.prepMinutes"><Clock :size="14" /> {{ t('common.min', { n: recipe.prepMinutes }) }}</template>
        <template v-if="recipe.servings > 1"><Users :size="14" /> {{ recipe.servings }}</template>
      </span>
    </div>
    <h3>{{ recipe.name }}</h3>
    <MacroSummary :macros="recipe.perServing" :label="recipe.servings > 1 ? t('recipes.perServing') : ''" compact />
  </RouterLink>
</template>

<style scoped>
.recipe { display: grid; gap: 0.6rem; color: var(--text); }
.recipe:hover { border-color: var(--accent); }
.recipe h3 { font-size: 1.15rem; }
.meta { gap: 0.3rem; }
.idea { background: color-mix(in srgb, var(--surface) 70%, var(--bg)); }
</style>
