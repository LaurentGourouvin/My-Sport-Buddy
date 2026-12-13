<script setup lang="ts">
import { Camera, Images, LoaderCircle, Lock, Trash2, X } from '@lucide/vue';
import { computed, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '../../i18n';
import { photoUrl } from '../../services/body';
import { isoDate } from '../../services/schedule';
import { PHOTO_POSES, type PhotoPose, type ProgressPhoto } from '../../services/types';
import { useBodyStore } from '../../stores/body';

/** Ajout de photos (une pose à la fois) et galerie par mois, avec une vue en grand pour supprimer. */
const { t } = useI18n();
const store = useBodyStore();
const date = ref(isoDate(new Date()));
const pose = ref<PhotoPose>('front');
const uploading = ref(false);
const error = ref('');

async function onFile(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = ''; // permet de reprendre la même photo
  if (!file) return;
  uploading.value = true;
  error.value = '';
  try {
    await store.addPhoto(date.value, pose.value, file);
    // Pose suivante proposée : face → profil → dos.
    pose.value = PHOTO_POSES[(PHOTO_POSES.indexOf(pose.value) + 1) % PHOTO_POSES.length];
  } catch {
    error.value = t('body.uploadError');
  } finally {
    uploading.value = false;
  }
}

const byMonth = computed(() => {
  const groups = new Map<string, ProgressPhoto[]>();
  for (const p of store.photos) groups.set(p.date.slice(0, 7), [...(groups.get(p.date.slice(0, 7)) ?? []), p]);
  return [...groups.entries()];
});
const monthLabel = (m: string) => formatDate(`${m}-01`, { month: 'long', year: 'numeric' });

const viewer = ref<HTMLDialogElement | null>(null);
const open = ref<ProgressPhoto | null>(null);
async function show(p: ProgressPhoto) {
  open.value = p;
  await nextTick();
  viewer.value?.showModal();
}
async function remove() {
  if (!open.value || !window.confirm(t('body.confirmDeletePhoto'))) return;
  await store.removePhoto(open.value.id);
  viewer.value?.close();
}
</script>

<template>
  <section class="card">
    <div class="card-title"><Camera :size="18" /><h2>{{ t('body.photosTitle') }}</h2></div>
    <p class="notice small"><Lock :size="16" /> {{ t('body.privacy') }}</p>

    <div class="add">
      <div>
        <label for="photo-date">{{ t('progress.date') }}</label>
        <input id="photo-date" v-model="date" type="date" :max="isoDate(new Date())" />
      </div>
      <fieldset class="poses">
        <legend class="field-label">{{ t('body.pose.label') }}</legend>
        <button v-for="p in PHOTO_POSES" :key="p" type="button" class="chip" :class="{ on: pose === p }" :aria-pressed="pose === p" @click="pose = p">
          {{ t(`body.pose.${p}`) }}
        </button>
      </fieldset>
      <!-- Le libellé sert de bouton : le champ fichier reste focusable au clavier (Entrée / Espace ouvrent le sélecteur). -->
      <input id="photo-file" type="file" accept="image/*" class="sr-only" :disabled="uploading" @change="onFile" />
      <label for="photo-file" class="btn btn-block pick" :class="{ busy: uploading }">
        <LoaderCircle v-if="uploading" :size="18" class="spin" /><Camera v-else :size="18" />
        {{ uploading ? t('body.uploading') : t('body.addPhoto', { pose: t(`body.pose.${pose}`).toLowerCase() }) }}
      </label>
      <p v-if="error" class="notice small" role="alert">{{ error }}</p>
      <p class="small muted">{{ t('body.photoTip') }}</p>
    </div>

    <template v-if="byMonth.length">
      <div class="card-title gallery-title"><Images :size="18" /><h3>{{ t('body.gallery') }}</h3></div>
      <section v-for="[month, list] in byMonth" :key="month" class="month">
        <h4 class="small muted">{{ monthLabel(month) }}</h4>
        <div class="thumbs">
          <button
            v-for="p in list" :key="p.id" type="button" class="thumb"
            :aria-label="t('body.photoAlt', { pose: t(`body.pose.${p.pose}`), date: formatDate(p.date) })" @click="show(p)"
          >
            <img :src="photoUrl(p.id)" alt="" loading="lazy" decoding="async" />
            <span class="tag">{{ t(`body.pose.${p.pose}`) }}</span>
          </button>
        </div>
      </section>
    </template>

    <dialog ref="viewer" class="viewer" :aria-label="t('body.photosTitle')" @close="open = null" @click.self="viewer?.close()" @keydown.esc="viewer?.close()">
      <div v-if="open" class="sheet">
        <div class="bar">
          <span class="small">{{ t(`body.pose.${open.pose}`) }} · {{ formatDate(open.date) }}</span>
          <button class="icon-btn" :aria-label="t('common.close')" @click="viewer?.close()"><X :size="18" /></button>
        </div>
        <img :src="photoUrl(open.id)" :alt="t('body.photoAlt', { pose: t(`body.pose.${open.pose}`), date: formatDate(open.date) })" />
        <button class="btn btn-danger btn-sm" @click="remove"><Trash2 :size="16" /> {{ t('common.delete') }}</button>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
.notice { margin-bottom: 1rem; }
.add { display: grid; gap: 0.75rem; }
.poses { display: flex; gap: 0.4rem; flex-wrap: wrap; border: 0; padding: 0; margin: 0; min-width: 0; }
.poses legend { padding: 0; width: 100%; }
.pick { margin: 0; color: var(--on-accent); font-size: 1rem; font-weight: 600; }
.pick.busy { pointer-events: none; opacity: 0.7; }
#photo-file:focus-visible + .pick { outline: 2px solid var(--accent); outline-offset: 2px; }
.poses .chip { min-height: 36px; padding: 0 0.9rem; }
.gallery-title { margin-top: 1.25rem; }
.month + .month { margin-top: 0.75rem; }
.month h4 { margin: 0 0 0.4rem; font-weight: 600; text-transform: capitalize; }
.thumbs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.4rem; }
@media (min-width: 720px) { .thumbs { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.thumb { position: relative; padding: 0; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--bg); cursor: pointer; aspect-ratio: 3 / 4; }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tag { position: absolute; left: 0.3rem; bottom: 0.3rem; padding: 0.05rem 0.4rem; border-radius: 6px; font-size: 0.7rem; font-weight: 600;
  background: color-mix(in srgb, var(--bg) 75%, transparent); color: var(--text); }
.viewer { padding: 0; border: 0; background: transparent; color: var(--text); width: 100%; max-width: 560px; margin: auto; }
.viewer::backdrop { background: rgb(0 0 0 / 0.8); }
.sheet { display: grid; gap: 0.75rem; justify-items: center; padding: 0.75rem; background: var(--bg); border: 1px solid var(--border); border-radius: 18px; }
.bar { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.sheet img { width: 100%; max-height: 72dvh; object-fit: contain; border-radius: 12px; }
@media (prefers-reduced-motion: no-preference) { .spin { animation: spin 1s linear infinite; } }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
