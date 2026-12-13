<script setup lang="ts">
import { LogOut, Palette, User } from '@lucide/vue';
import { onMounted, reactive } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { THEMES, useThemeStore } from '../stores/theme';
import { useTrainingStore } from '../stores/training';

const theme = useThemeStore();
const auth = useAuthStore();
const t = useTrainingStore();
const router = useRouter();
const form = reactive({ heightCm: 0, birthYear: 0, programStartDate: '', targetWeightKg: 80 });

onMounted(async () => {
  await t.loadDashboard();
  if (t.profile) Object.assign(form, {
    heightCm: t.profile.heightCm ?? 0,
    birthYear: t.profile.birthYear ?? 0,
    programStartDate: t.profile.programStartDate,
    targetWeightKg: t.profile.targetWeightKg,
  });
});

async function save() {
  await t.saveProfile({
    heightCm: form.heightCm || null,
    birthYear: form.birthYear || null,
    programStartDate: form.programStartDate,
    targetWeightKg: form.targetWeightKg,
  });
}
async function logout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <PageHeader eyebrow="Compte" title="Réglages" />
  <section class="card">
    <div class="card-title"><Palette :size="18" /><h2>Couleurs</h2></div>
    <div class="themes">
      <button v-for="th in THEMES" :key="th.id" :data-theme="th.id" class="theme" :class="{ on: theme.theme === th.id }" @click="theme.theme = th.id">
        <span class="swatch" />{{ th.label }}
      </button>
    </div>
  </section>
  <section class="card">
    <div class="card-title"><User :size="18" /><h2>Profil</h2></div>
    <form class="fields" @submit.prevent="save">
      <div><label for="h">Taille (cm)</label><input id="h" v-model.number="form.heightCm" type="number" /></div>
      <div><label for="b">Année de naissance</label><input id="b" v-model.number="form.birthYear" type="number" /></div>
      <div><label for="s">Début du programme</label><input id="s" v-model="form.programStartDate" type="date" /></div>
      <div><label for="tw">Poids visé (kg)</label><input id="tw" v-model.number="form.targetWeightKg" type="number" step="0.5" /></div>
      <button class="btn" type="submit">Enregistrer</button>
    </form>
  </section>
  <section class="card">
    <p class="muted">Connecté en tant que {{ auth.user?.email }}</p>
    <button class="btn btn-ghost" style="margin-top: 0.75rem" @click="logout"><LogOut :size="18" /> Se déconnecter</button>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.themes { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
@media (min-width: 768px) { .themes { grid-template-columns: repeat(4, 1fr); } }
.theme {
  display: flex; align-items: center; gap: 0.5rem; min-height: 48px; padding: 0.5rem 0.75rem;
  background: var(--bg); color: var(--text); border: 2px solid var(--surface-2); border-radius: 12px; cursor: pointer; font-size: 0.9rem;
}
.theme.on { border-color: var(--accent); }
.swatch { width: 22px; height: 22px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-2)); flex: none; }
.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; align-items: end; }
.fields .btn { grid-column: 1 / -1; }
</style>
