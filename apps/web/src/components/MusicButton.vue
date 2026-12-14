<script setup lang="ts">
import { Music, Settings } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePlaylistLabel } from '../composables/usePlaylistLabel';
import { openInSpotify } from '../services/music';
import type { Playlist } from '../services/types';
import { useTrainingStore } from '../stores/training';

/**
 * Bouton « Musique » de la séance : une seule playlist l'ouvre directement dans Spotify,
 * plusieurs s'affichent en liste, aucune renvoie vers Réglages.
 */
const { t } = useI18n();
const training = useTrainingStore();
const label = usePlaylistLabel();
const playlists = computed(() => training.profile?.playlists ?? []);
const open = ref(false);

function play(p: Playlist) {
  open.value = false;
  openInSpotify(p);
}
function onClick() {
  if (playlists.value.length === 1) play(playlists.value[0]);
  else open.value = !open.value;
}
</script>

<template>
  <div class="music">
    <RouterLink v-if="!playlists.length" class="chip" to="/reglages#musique"><Music :size="14" /> {{ t('music.setup') }}</RouterLink>
    <button v-else type="button" class="chip" :class="{ on: open }" :aria-expanded="playlists.length > 1 ? open : undefined" @click="onClick">
      <Music :size="14" /> {{ playlists.length === 1 ? label(playlists[0], 0) : t('music.button') }}
    </button>
    <ul v-if="open" class="menu card">
      <li v-for="(p, i) in playlists" :key="p.url">
        <button type="button" class="pick" @click="play(p)"><Music :size="16" /> <span>{{ label(p, i) }}</span></button>
      </li>
      <li><RouterLink class="pick muted" to="/reglages#musique"><Settings :size="16" /> <span>{{ t('music.manage') }}</span></RouterLink></li>
    </ul>
  </div>
</template>

<style scoped>
.music { display: grid; gap: 0.4rem; justify-items: start; }
.chip { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration: none; }
.menu { list-style: none; margin: 0; padding: 0.3rem; width: min(100%, 22rem); display: grid; gap: 0.15rem; }
.pick {
  display: flex; align-items: center; gap: 0.6rem; width: 100%; min-height: 44px; padding: 0.4rem 0.6rem; text-align: left;
  background: none; border: 0; border-radius: var(--radius); color: var(--text); font: inherit; cursor: pointer; text-decoration: none;
}
.pick span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pick:hover { background: var(--surface-2); }
.pick svg { flex: none; color: var(--accent-text); }
</style>
