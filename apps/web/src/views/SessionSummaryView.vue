<script setup lang="ts">
import {
  Car, Clock, Dumbbell, FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling, Medal,
  MessageSquareText, Motorbike, PawPrint, PersonStanding, Piano, Repeat, Trophy, WashingMachine, Weight,
} from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { formatClock } from '../services/format';
import type { NextTime } from '../services/types';
import { useProgramsStore } from '../stores/programs';
import { useSessionStore } from '../stores/session';
import { useTrainingStore } from '../stores/training';

const router = useRouter();
const session = useSessionStore();
const programs = useProgramsStore();
const t = useTrainingStore();
onMounted(() => t.loadCatalog());

const result = computed(() => session.result);
const s = computed(() => result.value?.summary);
const ICONS: Record<string, unknown> = { elephant: PawPrint, car: Car, piano: Piano, motorbike: Motorbike, sumo: PersonStanding, 'washing-machine': WashingMachine };
const fmt = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
/** On met en avant l'équivalence la plus « parlante » (au moins 1 objet, la plus grosse). */
const headline = computed(() => s.value?.comparisons.find((c) => c.count >= 1) ?? s.value?.comparisons[0]);

const RATINGS = [
  { value: 1, label: 'Dur', icon: FaceAngry },
  { value: 2, label: 'Bof', icon: FaceSlightlyFrowning },
  { value: 3, label: 'Correct', icon: FaceNeutral },
  { value: 4, label: 'Bien', icon: FaceSlightlySmiling },
  { value: 5, label: 'Top', icon: FaceGrinning },
];
const NEXT: NextTime[] = ['augmenter la charge', 'plus de reps', 'garder pareil', 'alléger'];

const rating = ref<number | null>(null);
const nextTime = ref<NextTime | null>(null);
const comment = ref('');
const saving = ref(false);

const confetti = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 97) % 100}%`,
  delay: `${(i % 12) * 0.12}s`,
  duration: `${2.4 + (i % 5) * 0.35}s`,
  rotate: `${(i * 47) % 360}deg`,
  color: ['var(--accent)', 'var(--accent-2)', 'var(--work)', 'var(--text)'][i % 4],
}));

async function done() {
  const id = result.value?.log.id;
  saving.value = true;
  try {
    if (id && (rating.value || nextTime.value || comment.value.trim())) {
      await programs.saveFeedback(id, {
        rating: rating.value ?? undefined,
        nextTime: nextTime.value ?? undefined,
        comment: comment.value.trim() || undefined,
      });
    }
    session.result = null;
    router.push('/progression');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div v-if="result && s" class="summary">
    <div class="confetti" aria-hidden="true">
      <i v-for="(c, i) in confetti" :key="i" :style="{ left: c.left, animationDelay: c.delay, animationDuration: c.duration, background: c.color, rotate: c.rotate }" />
    </div>

    <header class="hero">
      <span class="trophy"><Trophy :size="40" /></span>
      <p class="eyebrow">{{ result.programName }}</p>
      <h1>Séance terminée !</h1>
      <p class="muted">{{ result.log.workoutName }} : bien joué, c'est comme ça qu'on avance.</p>
    </header>

    <section class="stats">
      <div class="stat"><Clock :size="18" /><strong>{{ formatClock(result.log.durationSeconds ?? 0) }}</strong><span>durée</span></div>
      <div class="stat"><Weight :size="18" /><strong>{{ fmt(s.volumeKg) }} kg</strong><span>soulevés au total</span></div>
      <div class="stat"><Dumbbell :size="18" /><strong>{{ s.sets }}</strong><span>séries</span></div>
      <div class="stat"><Repeat :size="18" /><strong>{{ s.reps }}</strong><span>répétitions</span></div>
    </section>

    <section v-if="headline" class="card equiv">
      <p class="eyebrow">Ce que tu as soulevé, c'est…</p>
      <div class="big-equiv">
        <component :is="ICONS[headline.id]" :size="44" />
        <span><strong>{{ fmt(headline.count) }}</strong> {{ headline.label }}</span>
      </div>
      <div class="row wrap others">
        <span v-for="c in s.comparisons.filter((x) => x.id !== headline!.id)" :key="c.id" class="chip">
          <component :is="ICONS[c.id]" :size="14" /> {{ fmt(c.count) }} {{ c.label }}
        </span>
      </div>
    </section>

    <section v-if="s.personalRecords.length" class="card">
      <div class="card-title"><Medal :size="18" /><h2>Nouveaux records</h2></div>
      <ul class="prs">
        <li v-for="pr in s.personalRecords" :key="pr.exerciseId">
          <span>{{ t.exerciseById(pr.exerciseId)?.name ?? pr.exerciseId }}</span>
          <strong>{{ fmt(pr.weightKg) }} kg</strong>
          <span v-if="pr.previousKg" class="muted small">avant {{ fmt(pr.previousKg) }} kg</span>
          <span v-else class="muted small">première fois</span>
        </li>
      </ul>
    </section>

    <section class="card feedback">
      <div class="card-title"><MessageSquareText :size="18" /><h2>Ton ressenti</h2></div>
      <fieldset>
      <legend>Tu as aimé cette séance ?</legend>
      <div class="ratings">
        <button v-for="r in RATINGS" :key="r.value" :class="{ on: rating === r.value }" @click="rating = r.value">
          <component :is="r.icon" :size="26" /><span>{{ r.label }}</span>
        </button>
      </div>
      </fieldset>
      <fieldset>
      <legend>La prochaine fois…</legend>
      <div class="row wrap next">
        <button v-for="n in NEXT" :key="n" class="chip" :class="{ on: nextTime === n }" @click="nextTime = nextTime === n ? null : n">{{ n }}</button>
      </div>
      </fieldset>
      <label for="comment">Commentaire (optionnel)</label>
      <textarea id="comment" v-model="comment" maxlength="1000" placeholder="Ex. presse trop facile, monter à 90 kg. Épaule un peu sensible au développé." />
    </section>

    <button class="btn btn-block save" :disabled="saving" @click="done">Enregistrer et voir ma progression</button>
  </div>

  <div v-else class="card empty">
    <Trophy :size="36" />
    <p>Pas de séance à afficher.</p>
    <RouterLink to="/" class="btn">Retour à l'accueil</RouterLink>
  </div>
</template>

<style scoped>
.summary { position: relative; display: grid; gap: 1rem; max-width: 720px; margin: 0 auto; }
.confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 40; }
.confetti i { position: absolute; top: -20px; width: 8px; height: 14px; border-radius: 2px; opacity: 0; animation: fall linear 1 forwards; }
@keyframes fall {
  0% { transform: translateY(0) rotate(0); opacity: 1; }
  100% { transform: translateY(105vh) rotate(720deg); opacity: 0.2; }
}
@media (prefers-reduced-motion: reduce) { .confetti { display: none; } }
.hero { display: grid; justify-items: center; text-align: center; gap: 0.4rem; padding: 1rem 0 0.5rem; }
.trophy { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: var(--gradient); color: var(--on-accent); margin-bottom: 0.5rem;
  box-shadow: 0 0 0 10px color-mix(in srgb, var(--accent) 15%, transparent); }
@media (prefers-reduced-motion: no-preference) { .trophy { animation: pop 0.6s cubic-bezier(0.2, 1.6, 0.4, 1); } }
@keyframes pop { from { transform: scale(0.3); } to { transform: scale(1); } }
.hero h1 { font-size: 2.4rem; }
.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; }
@media (min-width: 720px) { .stats { grid-template-columns: repeat(4, 1fr); } }
.stat { display: grid; justify-items: center; gap: 0.15rem; padding: 0.9rem 0.5rem; border-radius: var(--radius); background: var(--surface); border: 1px solid var(--border); text-align: center; }
.stat svg { color: var(--accent); }
.stat strong { font-family: var(--font-display); font-size: 1.6rem; line-height: 1.1; }
.stat span { font-size: 0.75rem; color: var(--muted); }
.equiv { display: grid; gap: 0.8rem; text-align: center; justify-items: center; border-color: color-mix(in srgb, var(--accent) 45%, var(--border)); }
.big-equiv { display: flex; align-items: center; gap: 0.8rem; font-size: 1.3rem; }
.big-equiv svg { color: var(--accent); }
.big-equiv strong { font-family: var(--font-display); font-size: 2.6rem; color: var(--accent); }
.others { gap: 0.35rem; justify-content: center; }
.prs { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.prs li { display: grid; grid-template-columns: 1fr auto; column-gap: 0.75rem; padding: 0.6rem 0.8rem; border-radius: 12px; background: var(--bg); }
.prs strong { color: var(--accent); font-family: var(--font-display); font-size: 1.2rem; grid-row: span 2; align-self: center; }
.feedback { display: grid; gap: 0.6rem; }
fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: 0.4rem; }
legend { padding: 0; margin-bottom: 0.4rem; font-size: 0.8rem; font-weight: 600; color: var(--muted); }
.ratings { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.4rem; margin-bottom: 0.4rem; }
.ratings button { display: grid; justify-items: center; gap: 0.2rem; padding: 0.6rem 0.2rem; border-radius: 12px; cursor: pointer;
  background: var(--bg); border: 1px solid var(--border); color: var(--muted); font: inherit; font-size: 0.75rem; font-weight: 600; }
.ratings button.on { border-color: var(--accent); color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--bg)); }
.next { gap: 0.35rem; margin-bottom: 0.4rem; }
.next .chip { min-height: 36px; padding: 0 0.85rem; }
.save { min-height: 54px; }
</style>
