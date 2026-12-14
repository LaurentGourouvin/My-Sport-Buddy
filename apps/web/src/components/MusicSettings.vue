<script setup lang="ts">
import { ArrowUp, ExternalLink, Music, Plus, Trash2 } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePlaylistLabel } from '../composables/usePlaylistLabel';
import { openInSpotify, spotifyKind } from '../services/music';
import type { Playlist } from '../services/types';
import { useTrainingStore } from '../stores/training';

/** Réglages > Musique : liens Spotify à lancer pendant la séance (la première est la favorite). */
const { t } = useI18n();
const training = useTrainingStore();
const label = usePlaylistLabel();
const playlists = computed(() => training.profile?.playlists ?? []);
const MAX = 12;
const link = ref('');
const name = ref('');
const busy = ref(false);
const message = ref('');

async function save(next: Playlist[]) {
  busy.value = true;
  message.value = '';
  try {
    await training.saveProfile({ playlists: next });
  } catch {
    message.value = t('common.error');
  } finally {
    busy.value = false;
  }
}

/** L'API ne garde que les liens Spotify reconnus : si la liste n'a pas grandi, le lien était invalide ou déjà là. */
async function add() {
  const before = playlists.value.length;
  await save([...playlists.value, { name: name.value.trim(), url: link.value.trim() }]);
  if (message.value) return;
  if (playlists.value.length === before) {
    message.value = t('music.invalid');
    return;
  }
  link.value = '';
  name.value = '';
}
const remove = (i: number) => save(playlists.value.filter((_, j) => j !== i));
const makeFavorite = (i: number) => save([playlists.value[i], ...playlists.value.filter((_, j) => j !== i)]);
</script>

<template>
  <section id="musique" class="card">
    <div class="card-title"><Music :size="18" /><h2>{{ t('music.title') }}</h2></div>
    <p class="muted small">{{ t('music.intro') }}</p>
    <ul v-if="playlists.length" class="list">
      <li v-for="(p, i) in playlists" :key="p.url" class="item">
        <button class="open" type="button" :aria-label="t('music.openAria', { name: label(p, i) })" @click="openInSpotify(p)">
          <span class="name">{{ label(p, i) }}</span>
          <span class="muted small">{{ i === 0 ? t('music.favorite') : t(`music.kind.${spotifyKind(p.url)}`) }}</span>
        </button>
        <button v-if="i > 0" class="icon-btn" type="button" :disabled="busy" :aria-label="t('music.makeFavorite', { name: label(p, i) })" @click="makeFavorite(i)">
          <ArrowUp :size="16" />
        </button>
        <button class="icon-btn" type="button" :disabled="busy" :aria-label="t('music.remove', { name: label(p, i) })" @click="remove(i)">
          <Trash2 :size="16" />
        </button>
      </li>
    </ul>
    <form v-if="playlists.length < MAX" class="add" @submit.prevent="add">
      <div>
        <label for="music-link">{{ t('music.link') }}</label>
        <input id="music-link" v-model="link" type="url" inputmode="url" required maxlength="300" placeholder="https://open.spotify.com/playlist/…" />
      </div>
      <div>
        <label for="music-name">{{ t('music.name') }}</label>
        <input id="music-name" v-model="name" maxlength="60" :placeholder="t('music.namePlaceholder')" />
      </div>
      <button class="btn btn-ghost" type="submit" :disabled="busy || !link.trim()"><Plus :size="18" /> {{ t('music.add') }}</button>
    </form>
    <p class="muted small hint"><ExternalLink :size="14" /> {{ t('music.howTo') }}</p>
    <output v-if="message" class="notice small">{{ message }}</output>
  </section>
</template>

<style scoped>
.card { margin-bottom: 0.75rem; }
.small { margin-top: 0; }
.list { list-style: none; margin: 0.6rem 0; padding: 0; display: grid; gap: 0.4rem; }
.item { display: flex; align-items: center; gap: 0.4rem; }
.open {
  flex: 1; min-width: 0; min-height: 48px; display: grid; text-align: left; padding: 0.45rem 0.75rem; cursor: pointer; font-family: inherit;
  background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: var(--radius);
}
.open:hover { border-color: var(--accent); }
.name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.icon-btn { flex: none; }
.add { display: grid; gap: 0.6rem; margin: 0.6rem 0; }
.add .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; }
.hint { display: flex; gap: 0.4rem; align-items: flex-start; }
.hint svg { flex: none; margin-top: 0.15rem; }
output { display: block; margin-top: 0.5rem; }
</style>
