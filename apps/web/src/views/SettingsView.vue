<script setup lang="ts">
import { Compass, Database, Smartphone, Languages, LayoutTemplate, LogOut, Palette, RotateCcw, User } from '@lucide/vue';
import { onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import PageHeader from '../components/PageHeader.vue';
import MusicSettings from '../components/MusicSettings.vue';
import ReminderSettings from '../components/ReminderSettings.vue';
import { LOCALES, setLocale, type Locale } from '../i18n';
import { api } from '../services/api';
import { isInstalled, isIos } from '../services/pwa';
import { ACTIVITY_LEVELS, NUTRITION_GOALS, type UserProfile } from '../services/types';
import { useAuthStore } from '../stores/auth';
import { useProgramsStore } from '../stores/programs';
import { DESIGNS, THEMES, useThemeStore } from '../stores/theme';
import { useTrainingStore } from '../stores/training';

const { t, locale } = useI18n();
const theme = useThemeStore();
const auth = useAuthStore();
const training = useTrainingStore();
const programs = useProgramsStore();
const router = useRouter();
const route = useRoute();
const PROFILE_FIELDS = ['firstName', 'heightCm', 'birthYear', 'sex', 'programStartDate', 'targetWeightKg', 'activityLevel', 'nutritionGoal'] as const;
const form = reactive<Pick<UserProfile, (typeof PROFILE_FIELDS)[number]>>({
  firstName: null, heightCm: null, birthYear: null, sex: 'male', programStartDate: '', targetWeightKg: 80, activityLevel: 'moderate', nutritionGoal: 'bulk',
});
const saved = ref(false);
const installed = isInstalled();
const ios = isIos();
const devLogin = ref(false);
const demoBusy = ref(false);
const demoMsg = ref('');

onMounted(async () => {
  api<{ devLogin: boolean }>('/auth/options').then((o) => (devLogin.value = o.devLogin)).catch(() => undefined);
  await training.loadDashboard();
  const p = training.profile;
  if (p) Object.assign(form, Object.fromEntries(PROFILE_FIELDS.map((k) => [k, p[k]])));
  // Lien direct vers une carte (ex. /reglages#musique depuis la séance).
  if (route.hash) document.querySelector(route.hash)?.scrollIntoView({ block: 'start' });
});

/** Change la langue puis recharge les contenus servis par l'API dans cette langue. */
async function changeLocale(next: Locale) {
  await setLocale(next);
  await Promise.all([training.loadCatalog(true), programs.load(true)]);
}

async function save() {
  await training.saveProfile({ ...form, heightCm: form.heightCm || null, birthYear: form.birthYear || null, firstName: form.firstName?.trim() || null });
  saved.value = true;
}

/** Compte dev uniquement : remplace séances et pesées par un historique fictif de 11 semaines. */
async function generateDemo() {
  if (!window.confirm(t('settings.demoConfirm'))) return;
  demoBusy.value = true;
  demoMsg.value = '';
  try {
    const r = await api<{ sessions: number; weights: number }>('/dev/demo-data', { method: 'POST' });
    await Promise.all([training.loadDashboard(), programs.load(true)]);
    demoMsg.value = t('settings.demoDone', { sessions: r.sessions, weights: r.weights });
  } catch {
    demoMsg.value = t('settings.demoError');
  } finally {
    demoBusy.value = false;
  }
}
/** Relance la visite guidée (elle s'affiche dès que tourDoneAt est vide) depuis l'accueil. */
async function replayTour() {
  await training.saveProfile({ tourDoneAt: null });
  await router.push('/');
}

async function logout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <PageHeader :eyebrow="t('settings.eyebrow')" :title="t('settings.title')" />
  <section class="card">
    <div class="card-title"><Languages :size="18" /><h2>{{ t('settings.language') }}</h2></div>
    <fieldset class="choices">
      <legend class="sr-only">{{ t('settings.language') }}</legend>
      <label v-for="l in LOCALES" :key="l.code" class="choice" :class="{ on: locale === l.code }" :lang="l.code">
        <input type="radio" name="locale" class="sr-only" :value="l.code" :checked="locale === l.code" @change="changeLocale(l.code)" />
        {{ l.label }}
      </label>
    </fieldset>
  </section>
  <section class="card">
    <div class="card-title"><LayoutTemplate :size="18" /><h2>{{ t('settings.design') }}</h2></div>
    <div class="choices designs">
      <button
        v-for="d in DESIGNS"
        :key="d"
        class="choice design"
        :class="{ on: theme.design === d }"
        :aria-pressed="theme.design === d"
        @click="theme.design = d"
      >
        <span class="preview" :class="d" aria-hidden="true"><i /><i /><i /></span>
        <span><strong>{{ t(`design.${d}.title`) }}</strong><span class="muted small">{{ t(`design.${d}.desc`) }}</span></span>
      </button>
    </div>
  </section>
  <section class="card">
    <div class="card-title"><Palette :size="18" /><h2>{{ t('settings.colors') }}</h2></div>
    <div class="choices themes">
      <button v-for="th in THEMES" :key="th" :data-theme="th" class="choice" :class="{ on: theme.theme === th }" @click="theme.theme = th">
        <span class="swatch" />{{ t(`theme.${th}`) }}
      </button>
    </div>
  </section>
  <section class="card">
    <div class="card-title"><User :size="18" /><h2>{{ t('settings.profile') }}</h2></div>
    <form class="fields" @submit.prevent="save" @input="saved = false">
      <div class="full"><label for="fn">{{ t('settings.firstName') }}</label><input id="fn" v-model="form.firstName" maxlength="40" /></div>
      <div><label for="h">{{ t('settings.height') }}</label><input id="h" v-model.number="form.heightCm" type="number" /></div>
      <div><label for="b">{{ t('settings.birthYear') }}</label><input id="b" v-model.number="form.birthYear" type="number" /></div>
      <div><label for="s">{{ t('settings.start') }}</label><input id="s" v-model="form.programStartDate" type="date" /></div>
      <div><label for="tw">{{ t('settings.target') }}</label><input id="tw" v-model.number="form.targetWeightKg" type="number" step="0.5" /></div>
      <div class="full">
        <label for="sx">{{ t('settings.sexLabel') }}</label>
        <select id="sx" v-model="form.sex">
          <option value="male">{{ t('settings.sex.male') }}</option>
          <option value="female">{{ t('settings.sex.female') }}</option>
        </select>
      </div>
      <div class="wide">
        <label for="act">{{ t('nutrition.activity') }}</label>
        <select id="act" v-model="form.activityLevel">
          <option v-for="a in ACTIVITY_LEVELS" :key="a" :value="a">{{ t(`nutrition.act.${a}`) }}</option>
        </select>
      </div>
      <div class="wide">
        <label for="ng">{{ t('nutrition.goalLabel') }}</label>
        <select id="ng" v-model="form.nutritionGoal">
          <option v-for="g in NUTRITION_GOALS" :key="g" :value="g">{{ t(`nutrition.goal.${g}`) }}</option>
        </select>
      </div>
      <button class="btn" type="submit">{{ t('common.save') }}</button>
      <p v-if="saved" class="notice small full">{{ t('settings.saved') }}</p>
    </form>
  </section>
  <section class="card">
    <div class="card-title"><Compass :size="18" /><h2>{{ t('settings.guide') }}</h2></div>
    <div class="row-buttons">
      <button class="btn btn-ghost" @click="replayTour"><Compass :size="18" /> {{ t('settings.replayTour') }}</button>
      <RouterLink class="btn btn-ghost" to="/bienvenue"><RotateCcw :size="18" /> {{ t('settings.redoOnboarding') }}</RouterLink>
    </div>
  </section>
  <ReminderSettings />
  <MusicSettings />
  <section class="card">
    <div class="card-title"><Smartphone :size="18" /><h2>{{ t('settings.install.title') }}</h2></div>
    <p v-if="installed" class="muted">{{ t('settings.install.done') }}</p>
    <ol v-else-if="ios" class="steps">
      <li>{{ t('settings.install.ios1') }}</li>
      <li>{{ t('settings.install.ios2') }}</li>
      <li>{{ t('settings.install.ios3') }}</li>
    </ol>
    <p v-else class="muted">{{ t('settings.install.other') }}</p>
  </section>
  <section v-if="devLogin" class="card">
    <div class="card-title"><Database :size="18" /><h2>{{ t('settings.demo') }}</h2></div>
    <p class="muted small">{{ t('settings.demoText') }}</p>
    <button class="btn btn-ghost gap" :disabled="demoBusy" @click="generateDemo"><Database :size="18" /> {{ t('settings.demoButton') }}</button>
    <p v-if="demoMsg" class="notice small gap">{{ demoMsg }}</p>
  </section>
  <section class="card">
    <p class="muted">{{ t('settings.signedInAs', { email: auth.user?.email }) }}</p>
    <button class="btn btn-ghost gap" @click="logout"><LogOut :size="18" /> {{ t('settings.logout') }}</button>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.choices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
.themes { grid-template-columns: 1fr 1fr; }
@media (min-width: 768px) { .themes { grid-template-columns: repeat(5, 1fr); } }
.choice {
  display: flex; align-items: center; gap: 0.5rem; min-height: 48px; padding: 0.5rem 0.75rem;
  background: var(--bg); color: var(--text); border: 2px solid var(--surface-2); border-radius: 12px; cursor: pointer; font-size: 0.9rem;
}
.choice.on { border-color: var(--accent); }
.choice:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
fieldset.choices { border: 0; padding: 0; margin: 0; min-width: 0; }
label.choice { margin: 0; font-weight: 400; }
.gap { margin-top: 0.75rem; }
.full { grid-column: 1 / -1; }
.designs { grid-template-columns: 1fr; }
@media (min-width: 560px) { .designs { grid-template-columns: 1fr 1fr; } }
.design { align-items: center; gap: 0.85rem; padding: 0.7rem; text-align: left; font-family: inherit; }
.design strong { display: block; }
/* Aperçu miniature de chaque design : un titre et deux cartes. */
.preview {
  flex: none; display: grid; gap: 4px; align-content: start; width: 64px; height: 52px; padding: 6px;
  background: var(--surface); border: 1px solid var(--border); border-radius: 6px; overflow: hidden;
}
.preview i { display: block; height: 10px; background: var(--surface-2); border-radius: 3px; }
.preview i:first-child { width: 55%; height: 8px; background: var(--accent); border-radius: 1px; }
.preview.modern { border-radius: 14px; border-color: transparent; background: var(--bg); }
.preview.modern i { border-radius: 6px; height: 12px; background: var(--surface-2); }
.preview.modern i:first-child { width: 45%; height: 8px; background: var(--accent); border-radius: 999px; }
.swatch { width: 22px; height: 22px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-2)); flex: none; }
.fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.6rem; align-items: end; }
/* Listes aux libellés longs : pleine largeur sur téléphone, côte à côte au-delà. */
.wide { grid-column: 1 / -1; }
@media (min-width: 560px) { .wide { grid-column: auto; } }
.fields .btn { grid-column: 1 / -1; }
.steps { margin: 0; padding-left: 1.2rem; display: grid; gap: 0.35rem; }
.row-buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.row-buttons .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; flex: 1 1 14rem; }
</style>
