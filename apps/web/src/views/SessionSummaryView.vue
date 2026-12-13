<script setup lang="ts">
import { FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling, MessageSquareText, Trophy } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import WorkoutRecapView from '../components/WorkoutRecapView.vue';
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
  <div v-if="result" class="summary">
    <div class="confetti" aria-hidden="true">
      <i v-for="(c, i) in confetti" :key="i" :style="{ left: c.left, animationDelay: c.delay, animationDuration: c.duration, background: c.color, rotate: c.rotate }" />
    </div>

    <WorkoutRecapView :recap="result" :program-name="result.programName" animate />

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
