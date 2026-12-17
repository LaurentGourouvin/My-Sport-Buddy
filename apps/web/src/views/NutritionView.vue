<script setup lang="ts">
import DecimalInput from '../components/DecimalInput.vue';
import { Apple, Beef, Calculator, Droplets, Flame, Info, Pill, Utensils, Wheat } from '@lucide/vue';
import { onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import NutritionTabs from '../components/NutritionTabs.vue';
import PageHeader from '../components/PageHeader.vue';
import { api } from '../services/api';
import { ACTIVITY_LEVELS as ACTIVITIES, NUTRITION_GOALS as GOALS, type NutritionAdvice, type NutritionTargets } from '../services/types';
import { useTrainingStore } from '../stores/training';

const training = useTrainingStore();
const { t } = useI18n();
const advice = ref<NutritionAdvice | null>(null);
const targets = ref<NutritionTargets | null>(null);
const sectionIcons: Record<string, unknown> = { principes: Flame, proteines: Beef, 'glucides-lipides': Wheat, complements: Pill, seances: Droplets };
const form = reactive({ weightKg: 71, heightCm: 178, age: 30, sex: 'male', activity: 'moderate', goal: 'bulk' });

async function compute() {
  const qs = new URLSearchParams(Object.entries(form).map(([k, v]) => [k, String(v)]));
  targets.value = await api<NutritionTargets>(`/nutrition/targets?${qs}`);
}

onMounted(async () => {
  await training.loadDashboard();
  const p = training.profile;
  if (training.weights.entries.length) form.weightKg = training.weights.entries.at(-1)!.weightKg;
  if (p?.heightCm) form.heightCm = p.heightCm;
  if (p?.birthYear) form.age = new Date().getFullYear() - p.birthYear;
  if (p?.sex) form.sex = p.sex;
  if (p) Object.assign(form, { activity: p.activityLevel, goal: p.nutritionGoal });
  advice.value = await api<NutritionAdvice>('/nutrition/advice');
  await compute();
});
</script>

<template>
  <PageHeader :eyebrow="t('nutrition.eyebrow')" :title="t('nutrition.title')" :subtitle="t('nutrition.subtitle')" />
  <NutritionTabs />
  <p v-if="advice" class="notice small disclaimer"><Info :size="16" /> {{ advice.disclaimer }}</p>

  <section class="card calc">
    <div class="card-title"><Calculator :size="18" /><h2>{{ t('nutrition.myTargets') }}</h2></div>
    <form class="fields" @submit.prevent="compute">
      <div><label for="w">{{ t('nutrition.weight') }}</label><DecimalInput id="w" v-model="form.weightKg" /></div>
      <div><label for="h">{{ t('nutrition.height') }}</label><input id="h" v-model.number="form.heightCm" type="number" inputmode="numeric" /></div>
      <div><label for="a">{{ t('nutrition.age') }}</label><input id="a" v-model.number="form.age" type="number" inputmode="numeric" /></div>
      <div><label for="act">{{ t('nutrition.activity') }}</label>
        <select id="act" v-model="form.activity">
          <option v-for="a in ACTIVITIES" :key="a" :value="a">{{ t(`nutrition.act.${a}`) }}</option>
        </select>
      </div>
      <div><label for="g">{{ t('nutrition.goalLabel') }}</label>
        <select id="g" v-model="form.goal">
          <option v-for="g in GOALS" :key="g" :value="g">{{ t(`nutrition.goal.${g}`) }}</option>
        </select>
      </div>
      <button class="btn" type="submit">{{ t('nutrition.compute') }}</button>
    </form>

    <div v-if="targets" class="stats">
      <div><strong>{{ targets.targetKcal }}</strong><span>{{ t('nutrition.kcalDay') }}</span></div>
      <div><strong>{{ targets.proteinG }} g</strong><span>{{ t('nutrition.protein') }}</span></div>
      <div><strong>{{ targets.carbsG }} g</strong><span>{{ t('nutrition.carbs') }}</span></div>
      <div><strong>{{ targets.fatG }} g</strong><span>{{ t('nutrition.fat') }}</span></div>
    </div>
    <p v-if="targets && form.goal === 'bulk'" class="muted">
      {{ t('nutrition.bulkHint', { kcal: targets.maintenanceKcal, min: targets.weeklyGainKg[0], max: targets.weeklyGainKg[1] }) }}
    </p>
  </section>

  <template v-if="advice">
    <section class="card">
      <div class="card-title"><Utensils :size="18" /><h2>{{ t('nutrition.sampleDay') }}</h2></div>
      <div v-for="m in advice.sampleDay" :key="m.moment" class="meal">
        <strong>{{ m.moment }}</strong>
        <span>{{ m.example }}</span>
        <span class="chip chip-accent">{{ t('nutrition.proteinShort', { n: m.proteinG }) }}</span>
      </div>
    </section>
    <div class="grid grid-2">
      <section v-for="s in advice.sections" :key="s.id" class="card">
        <div class="card-title"><component :is="sectionIcons[s.id] ?? Apple" :size="18" /><h2>{{ s.title }}</h2></div>
        <ul><li v-for="i in s.items" :key="i">{{ i }}</li></ul>
      </section>
    </div>
  </template>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.disclaimer { margin-bottom: 1rem; }
.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; align-items: end; }
.fields .btn { grid-column: 1 / -1; }
@media (min-width: 768px) { .fields { grid-template-columns: repeat(3, 1fr); } .fields .btn { grid-column: auto; } }
.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; margin: 1rem 0 0.5rem; }
@media (min-width: 768px) { .stats { grid-template-columns: repeat(4, 1fr); } }
.stats div { background: var(--surface-2); border-radius: 12px; padding: 0.75rem; text-align: center; }
.stats strong { display: block; font-family: var(--font-display); font-size: 1.8rem; color: var(--accent-text); }
.stats span { font-size: 0.8rem; color: var(--muted); }
.meal { display: grid; gap: 0.2rem; padding: 0.6rem 0; border-bottom: 1px solid var(--surface-2); }
.meal:last-child { border-bottom: 0; }
@media (min-width: 768px) { .meal { grid-template-columns: 180px 1fr auto; align-items: center; } }
ul { padding-left: 1.1rem; margin: 0; }
li { margin-bottom: 0.4rem; }
</style>
