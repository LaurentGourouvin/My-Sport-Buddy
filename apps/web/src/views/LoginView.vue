<script setup lang="ts">
import {
  CalendarDays, Check, ChefHat, Dumbbell, Globe, LayoutGrid, LineChart, PartyPopper, Smartphone, Timer, Trophy, Zap,
} from '@lucide/vue';
import { onMounted, ref, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import BarChart from '../components/BarChart.vue';
import DisciplineIcon from '../components/DisciplineIcon.vue';
import MuscleMap from '../components/MuscleMap.vue';
import CelebrationCard from '../components/landing/CelebrationCard.vue';
import RingGauge from '../components/landing/RingGauge.vue';
import WeekStrip from '../components/landing/WeekStrip.vue';
import { formatNumber, LOCALES, setLocale, type Locale } from '../i18n';
import { api } from '../services/api';
import { DISCIPLINES } from '../services/catalog';
import { formatClock } from '../services/format';
import { enumLabel } from '../services/labels';

const route = useRoute();
const { t, locale } = useI18n();
const devLogin = ref(false);
onMounted(async () => {
  try {
    devLogin.value = (await api<{ devLogin: boolean }>('/auth/options')).devLogin;
  } catch {
    devLogin.value = false;
  }
});
const changeLocale = (code: Locale) => setLocale(code);

// Valeurs d'exemple pour les aperçus (pas de données réelles avant connexion).
const REST_SECONDS = 90;
const SETS = [{ kg: 60, reps: 10, done: true }, { kg: 60, reps: 10, done: true }, { kg: 62.5, reps: 8, done: false }];
const WEEK_BARS = [1, 2, 2, 3, 2, 3, 4, 3].map((value, i, all) => ({ label: '', value, highlight: i === all.length - 1 }));
const MACROS = [
  { key: 'macros.protein', value: 30, color: 'var(--accent)' },
  { key: 'macros.carbs', value: 45, color: 'var(--accent-2)' },
  { key: 'macros.fat', value: 25, color: 'var(--muted)' },
];

/** Une tuile par grande partie de l'appli ; `visual` = l'aperçu graphique affiché dans la tuile. */
type Visual = 'programs' | 'muscles' | 'calendar' | 'timer' | 'celebration' | 'progress' | 'nutrition';
const FEATURES: { key: string; icon: Component; visual: Visual; wide?: boolean }[] = [
  { key: 'programs', icon: LayoutGrid, visual: 'programs', wide: true },
  { key: 'exercises', icon: Dumbbell, visual: 'muscles' },
  { key: 'calendar', icon: CalendarDays, visual: 'calendar' },
  { key: 'session', icon: Timer, visual: 'timer' },
  { key: 'celebration', icon: PartyPopper, visual: 'celebration' },
  { key: 'progress', icon: LineChart, visual: 'progress' },
  { key: 'nutrition', icon: ChefHat, visual: 'nutrition', wide: true },
];
const STEPS = ['step1', 'step2', 'step3'];
</script>

<template>
  <div class="landing">
    <header class="top">
      <span class="brand"><span class="logo"><Zap :size="20" :stroke-width="2.5" /></span>Reprise<span class="dot">.</span></span>
      <fieldset class="bare langs">
        <legend class="sr-only">{{ t('login.language') }}</legend>
        <Globe :size="16" class="muted" aria-hidden="true" />
        <label v-for="l in LOCALES" :key="l.code" :class="{ on: locale === l.code }" :lang="l.code" :title="l.label">
          <input type="radio" name="locale" class="sr-only" :value="l.code" :checked="locale === l.code" @change="changeLocale(l.code)" />
          {{ l.code.toUpperCase() }}
        </label>
      </fieldset>
    </header>

    <section class="hero">
      <div class="pitch">
        <p class="eyebrow">{{ t('login.tagline') }}</p>
        <h1>
          <span>{{ t('login.title1') }}</span>
          <span>{{ t('login.title2') }}</span>
          <span class="grad">{{ t('login.title3') }}</span>
        </h1>
        <p class="lead muted">{{ t('login.lead') }}</p>
        <div class="actions">
          <a class="btn" href="/api/auth/google">{{ t('login.google') }}</a>
          <a v-if="devLogin" class="btn btn-ghost" href="/api/auth/dev-login">{{ t('login.dev') }}</a>
        </div>
        <p v-if="route.query.error === 'forbidden'" class="notice">{{ t('login.forbidden') }}</p>
        <ul class="badges">
          <li><Smartphone :size="15" /> {{ t('login.badgeMobile') }}</li>
          <li><Globe :size="15" /> Français · English · Italiano</li>
        </ul>
      </div>

      <div class="showcase" aria-hidden="true">
        <div class="glow" />
        <div class="phone">
          <div class="phone-head">
            <span class="eyebrow">{{ t('login.preview.session') }}</span>
            <strong>{{ t('login.preview.exercise') }}</strong>
          </div>
          <ul class="sets">
            <li v-for="(s, i) in SETS" :key="i" :class="{ done: s.done }">
              <span>{{ t('login.preview.set', { n: i + 1 }) }}</span>
              <span>{{ t('common.kg', { n: formatNumber(s.kg) }) }} × {{ s.reps }}</span>
              <span class="tick"><Check v-if="s.done" :size="14" /></span>
            </li>
          </ul>
          <div class="rest">
            <RingGauge :parts="[{ value: 2, color: 'var(--accent)' }, { value: 1, color: 'transparent' }]" :size="84" :label="formatClock(REST_SECONDS * 2 / 3)" :caption="t('login.preview.rest')" />
          </div>
        </div>
        <div class="float card"><CelebrationCard /></div>
      </div>
    </section>

    <section class="features">
      <h2 class="section-title">{{ t('login.featuresTitle') }}</h2>
      <div class="grid">
        <article v-for="f in FEATURES" :key="f.key" class="feature card" :class="{ wide: f.wide }">
          <div class="feature-text">
            <span class="ico"><component :is="f.icon" :size="20" /></span>
            <h3>{{ t(`login.features.${f.key}.title`) }}</h3>
            <p class="muted">{{ t(`login.features.${f.key}.text`) }}</p>
          </div>
          <div class="visual" aria-hidden="true">
            <ul v-if="f.visual === 'programs'" class="disciplines">
              <li v-for="d in DISCIPLINES" :key="d"><DisciplineIcon :discipline="d" :size="22" /> {{ enumLabel('discipline', d) }}</li>
              <li class="plan"><CalendarDays :size="22" /> {{ t('login.plan12') }}</li>
            </ul>
            <MuscleMap v-else-if="f.visual === 'muscles'" class="mm" :primary="['quadriceps', 'fessiers']" :secondary="['ischio-jambiers', 'lombaires']" />
            <WeekStrip v-else-if="f.visual === 'calendar'" />
            <RingGauge
              v-else-if="f.visual === 'timer'" :parts="[{ value: 3, color: 'var(--accent)' }, { value: 1, color: 'transparent' }]"
              :label="formatClock(REST_SECONDS * 3 / 4)" :caption="t('login.preview.rest')"
            />
            <blockquote v-else-if="f.visual === 'celebration'" class="quote">
              <Trophy :size="22" />
              <p>{{ t('login.preview.quote') }}</p>
            </blockquote>
            <BarChart v-else-if="f.visual === 'progress'" :bars="WEEK_BARS" />
            <div v-else class="macros">
              <RingGauge :parts="MACROS" :size="110" label="2 900" :caption="t('macros.kcal')" />
              <ul>
                <li v-for="m in MACROS" :key="m.key"><span class="swatch" :style="{ background: m.color }" /> {{ t(m.key) }} {{ m.value }} %</li>
              </ul>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section class="steps">
      <h2 class="section-title">{{ t('login.stepsTitle') }}</h2>
      <ol>
        <li v-for="(s, i) in STEPS" :key="s">
          <span class="num">{{ i + 1 }}</span>
          <strong>{{ t(`login.${s}.title`) }}</strong>
          <span class="muted">{{ t(`login.${s}.text`) }}</span>
        </li>
      </ol>
    </section>

    <section class="final card">
      <h2>{{ t('login.ctaTitle') }}</h2>
      <a class="btn" href="/api/auth/google">{{ t('login.google') }}</a>
      <p class="muted small">{{ t('login.closed') }}</p>
    </section>
  </div>
</template>

<style scoped>
.landing { display: grid; gap: 3rem; padding-bottom: 2rem; }
@media (min-width: 1024px) { .landing { gap: 4.5rem; } }

/* En-tête */
.top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.brand { display: inline-flex; align-items: center; gap: 0.55rem; font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; }
.brand .dot { color: var(--accent-text); margin-left: -0.5rem; }
.logo { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: var(--gradient); color: var(--on-accent); }
.langs { display: flex; align-items: center; gap: 0.25rem; padding: 0.25rem 0.4rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); }
.langs label { margin: 0; padding: 0.3rem 0.6rem; border-radius: 999px; font-size: 0.8rem; font-weight: 600; color: var(--muted); cursor: pointer; }
.langs label.on { background: var(--surface-2); color: var(--text); }
.langs label:focus-within { outline: 2px solid var(--accent); }

/* Hero */
.hero { display: grid; gap: 2.5rem; align-items: center; }
@media (min-width: 900px) { .hero { grid-template-columns: 1.1fr 1fr; } }
.pitch { display: grid; gap: 1rem; justify-items: start; }
h1 { display: grid; font-size: clamp(2.8rem, 11vw, 4.6rem); line-height: 0.98; text-transform: uppercase; }
.grad { background: var(--gradient); -webkit-background-clip: text; background-clip: text; color: transparent; }
.lead { font-size: 1.05rem; max-width: 34rem; }
.actions { display: flex; flex-wrap: wrap; gap: 0.6rem; }
.badges { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; font-size: 0.85rem; color: var(--muted); }
.badges li { display: inline-flex; align-items: center; gap: 0.4rem; }
.badges svg { color: var(--accent-text); }

/* Aperçu téléphone */
.showcase { position: relative; display: grid; justify-items: center; padding: 1rem 0 3.5rem; }
.glow { position: absolute; inset: 10% 5%; background: var(--gradient); filter: blur(70px); opacity: 0.28; border-radius: 50%; }
.phone { position: relative; width: min(290px, 82vw); display: grid; gap: 0.75rem; padding: 1.1rem; border-radius: 34px;
  background: var(--surface); border: 1px solid var(--border); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.7); transform: rotate(-3deg); }
.phone-head { display: grid; gap: 0.15rem; }
.phone-head strong { font-family: var(--font-display); font-size: 1.3rem; }
.sets { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.35rem; font-size: 0.85rem; }
.sets li { display: grid; grid-template-columns: 1fr auto 22px; gap: 0.5rem; align-items: center; padding: 0.45rem 0.6rem; border-radius: 10px; background: var(--bg); }
.sets .tick { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--border); }
.sets .done .tick { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.rest { display: flex; align-items: center; gap: 0.8rem; }
.float { position: absolute; right: max(0px, calc(50% - 220px)); bottom: 0; padding: 1rem 1.2rem; transform: rotate(4deg);
  box-shadow: 0 20px 40px -15px rgb(0 0 0 / 0.7); animation: float 5s ease-in-out infinite; }
@keyframes float { 50% { translate: 0 -8px; } }
@media (prefers-reduced-motion: reduce) { .float { animation: none; } }

/* Fonctionnalités */
.section-title { font-size: 1.6rem; margin-bottom: 1rem; text-transform: uppercase; }
.grid { display: grid; gap: 0.85rem; }
@media (min-width: 720px) { .grid { grid-template-columns: repeat(2, 1fr); } .wide { grid-column: span 2; } }
@media (min-width: 1024px) { .grid { grid-template-columns: repeat(3, 1fr); } .wide { grid-column: span 2; } }
.feature { display: grid; gap: 1rem; align-content: space-between; overflow: hidden; }
.wide { align-items: center; }
@media (min-width: 720px) { .wide { grid-template-columns: 1fr 1fr; } }
.feature-text { display: grid; gap: 0.4rem; }
.ico { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent-text); }
h3 { font-size: 1.2rem; }
.visual { display: grid; place-items: center; min-height: 120px; padding: 0.9rem; border-radius: 14px; background: var(--bg); }
.visual :deep(figure), .visual > ol { width: 100%; }
.visual .mm { max-width: 200px; }
.quote { margin: 0; display: grid; justify-items: center; gap: 0.6rem; text-align: center; color: var(--accent-text); }
.quote p { font-family: var(--font-quote); font-style: italic; font-size: 1.15rem; color: var(--text); max-width: 22rem; }
.disciplines { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }
.disciplines li { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.75rem; border-radius: 999px; background: var(--surface-2); font-weight: 600; font-size: 0.9rem; }
.disciplines svg { color: var(--accent-text); }
.disciplines .plan { background: var(--gradient); color: var(--on-accent); }
.disciplines .plan svg { color: inherit; }
.macros { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 1.25rem; }
.macros ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.4rem; font-size: 0.9rem; }
.swatch { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 0.35rem; }

/* Étapes */
.steps ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.85rem; }
@media (min-width: 720px) { .steps ol { grid-template-columns: repeat(3, 1fr); } }
.steps li { display: grid; gap: 0.3rem; padding: 1.1rem; border-radius: var(--radius); border: 1px dashed var(--border); }
.num { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--gradient); color: var(--on-accent); font-family: var(--font-display); font-weight: 700; margin-bottom: 0.3rem; }

/* Appel final */
.final { display: grid; justify-items: center; gap: 0.8rem; text-align: center; padding: 2rem 1rem;
  background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent) 18%, var(--surface)), var(--surface)); }
.final h2 { font-size: 1.8rem; text-transform: uppercase; }
</style>
