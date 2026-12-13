<script setup lang="ts">
import { BookOpen, ChefHat, Lightbulb, Plus } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import NutritionTabs from '../components/NutritionTabs.vue';
import PageHeader from '../components/PageHeader.vue';
import RecipeCard from '../components/RecipeCard.vue';
import { CATEGORIES, categoryLabel, type RecipeCategory } from '../services/recipes';
import { useRecipesStore } from '../stores/recipes';

const { t } = useI18n();
const store = useRecipesStore();
const filter = ref<RecipeCategory | ''>('');
const ready = ref(false);

onMounted(async () => {
  await store.load(true);
  ready.value = true;
});

const mine = computed(() => store.recipes.filter((r) => !filter.value || r.category === filter.value));
const usedCategories = computed(() => CATEGORIES.filter((c) => store.recipes.some((r) => r.category === c.id)));
</script>

<template>
  <PageHeader :eyebrow="t('nutrition.eyebrow')" :title="t('nutrition.title')" :subtitle="t('recipes.subtitle')">
    <RouterLink to="/nutrition/recettes/nouvelle" class="btn"><Plus :size="18" /> {{ t('common.create') }}</RouterLink>
  </PageHeader>
  <NutritionTabs />

  <section class="stack" aria-labelledby="mine-title">
    <div class="row between">
      <h2 id="mine-title" class="row"><BookOpen :size="18" class="accent" /> {{ t('recipes.mine') }}</h2>
      <span class="muted small">{{ store.recipes.length }}</span>
    </div>

    <div v-if="usedCategories.length > 1" class="row wrap chips">
      <button class="chip" :class="{ on: !filter }" @click="filter = ''">{{ t('recipes.allCategories') }}</button>
      <button v-for="c in usedCategories" :key="c.id" class="chip" :class="{ on: filter === c.id }" @click="filter = c.id">
        <component :is="c.icon" :size="14" /> {{ categoryLabel(c.id) }}
      </button>
    </div>

    <div v-if="ready && !store.recipes.length" class="card empty">
      <ChefHat :size="36" />
      <p>{{ t('recipes.empty') }}</p>
      <RouterLink to="/nutrition/recettes/nouvelle" class="btn"><Plus :size="18" /> {{ t('recipes.createMine') }}</RouterLink>
    </div>

    <div class="grid grid-2">
      <RecipeCard v-for="r in mine" :key="r.id" :recipe="r" :to="`/nutrition/recettes/${r.id}`" />
    </div>
  </section>

  <section class="stack ideas" aria-labelledby="ideas-title">
    <div>
      <h2 id="ideas-title" class="row"><Lightbulb :size="18" class="accent" /> {{ t('recipes.ideas') }}</h2>
      <p class="muted small">{{ t('recipes.ideasHint') }}</p>
    </div>
    <div class="grid grid-2">
      <RecipeCard v-for="r in store.ideas" :key="r.id" :recipe="r" :to="`/nutrition/recettes/idee/${r.id}`" idea />
    </div>
  </section>
</template>

<style scoped>
h2.row { gap: 0.5rem; }
.accent { color: var(--accent-text); }
.chips { gap: 0.35rem; }
.ideas { margin-top: 2rem; }
</style>
