<script setup lang="ts">
import { ArrowRight, Columns2, ImageOff } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../../i18n';
import { photoUrl, signed } from '../../services/body';
import { PHOTO_POSES, type PhotoPose } from '../../services/types';
import { useBodyStore } from '../../stores/body';

/** Avant / après entre deux mois : photos de la même pose côte à côte, poids moyen et mensurations. */
const { t } = useI18n();
const store = useBodyStore();
const pose = ref<PhotoPose>('front');
const c = computed(() => store.comparison);
const shown = computed(() => c.value?.photos.find((p) => p.pose === pose.value));
const monthLabel = (m: string) => formatDate(`${m}-01`, { month: 'long', year: 'numeric' });
/** Libellé court dans les listes : deux listes côte à côte en 360 px. */
const shortMonth = (m: string) => formatDate(`${m}-01`, { month: 'short', year: 'numeric' });
const fmt = (n: number | null, unit: 'kg' | 'cm') => (n === null ? '–' : t(`body.unit.${unit}`, { n: formatNumber(n) }));
const fmtDelta = (n: number | null, unit: 'kg' | 'cm') => (n === null ? '' : signed(n, (v) => t(`body.unit.${unit}`, { n: formatNumber(v) })));
const rows = computed(() => {
  if (!c.value) return [];
  const weight = c.value.weight.before !== null || c.value.weight.after !== null
    ? [{ id: 'weight', label: t('body.weightAvg'), unit: 'kg' as const, ...c.value.weight }]
    : [];
  return [...weight, ...c.value.measurements.map((m) => ({ id: m.key, label: t(`body.measure.${m.key}`), unit: 'cm' as const, ...m }))];
});
const select = (which: 'from' | 'to', month: string) =>
  store.compare(which === 'from' ? month : c.value?.from, which === 'to' ? month : c.value?.to);
</script>

<template>
  <section class="card">
    <div class="card-title"><Columns2 :size="18" /><h2>{{ t('body.compareTitle') }}</h2></div>
    <p v-if="!c" class="muted">{{ t('body.compareEmpty') }}</p>
    <template v-else>
      <div class="months">
        <div>
          <label for="body-from">{{ t('body.before') }}</label>
          <select id="body-from" :value="c.from" @change="select('from', ($event.target as HTMLSelectElement).value)">
            <option v-for="m in store.months" :key="m" :value="m">{{ shortMonth(m) }}</option>
          </select>
        </div>
        <ArrowRight :size="18" class="arrow" aria-hidden="true" />
        <div>
          <label for="body-to">{{ t('body.after') }}</label>
          <select id="body-to" :value="c.to" @change="select('to', ($event.target as HTMLSelectElement).value)">
            <option v-for="m in store.months" :key="m" :value="m">{{ shortMonth(m) }}</option>
          </select>
        </div>
      </div>
      <p v-if="c.from === c.to" class="small muted same">{{ t('body.sameMonth') }}</p>

      <fieldset class="poses">
        <legend class="sr-only">{{ t('body.pose.label') }}</legend>
        <button v-for="p in PHOTO_POSES" :key="p" type="button" class="chip" :class="{ on: pose === p }" :aria-pressed="pose === p" @click="pose = p">
          {{ t(`body.pose.${p}`) }}
        </button>
      </fieldset>
      <div class="pair">
        <figure v-for="side in (['before', 'after'] as const)" :key="side">
          <img
            v-if="shown?.[side]" :src="photoUrl(shown[side].id)" loading="lazy" decoding="async"
            :alt="t('body.photoAlt', { pose: t(`body.pose.${pose}`), date: formatDate(shown[side].date) })"
          />
          <div v-else class="empty"><ImageOff :size="26" /><span class="small">{{ t('body.noPhoto') }}</span></div>
          <figcaption class="small muted">{{ shown?.[side] ? formatDate(shown[side].date) : monthLabel(side === 'before' ? c.from : c.to) }}</figcaption>
        </figure>
      </div>

      <table v-if="rows.length" class="deltas">
        <thead>
          <tr><th scope="col"><span class="sr-only">{{ t('body.measureCol') }}</span></th><th scope="col">{{ t('body.before') }}</th><th scope="col">{{ t('body.after') }}</th><th scope="col">{{ t('body.change') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <th scope="row">{{ r.label }}</th>
            <td>{{ fmt(r.before, r.unit) }}</td>
            <td>{{ fmt(r.after, r.unit) }}</td>
            <td><span v-if="r.delta !== null" class="chip chip-accent">{{ fmtDelta(r.delta, r.unit) }}</span></td>
          </tr>
        </tbody>
      </table>
      <p v-else class="small muted">{{ t('body.noMeasureToCompare') }}</p>
    </template>
  </section>
</template>

<style scoped>
.months { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: end; gap: 0.5rem; }
.arrow { color: var(--muted); margin-bottom: 14px; }
.same { margin-top: 0.5rem; }
.poses { display: flex; gap: 0.4rem; margin: 1rem 0 0.75rem; flex-wrap: wrap; border: 0; padding: 0; min-width: 0; }
.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; }
figure { margin: 0; display: grid; gap: 0.3rem; text-align: center; }
figure img, .empty { width: 100%; aspect-ratio: 3 / 4; border-radius: var(--radius-sm); background: var(--bg); border: 1px solid var(--border); }
figure img { object-fit: cover; }
.empty { display: grid; place-content: center; justify-items: center; gap: 0.4rem; color: var(--muted); }
@media (min-width: 720px) { .pair { max-width: 520px; } }
.deltas { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
.deltas th, .deltas td { padding: 0.45rem 0.25rem; text-align: right; border-bottom: 1px solid var(--surface-2); white-space: nowrap; }
.deltas thead th { font-size: 0.75rem; color: var(--muted); font-weight: 600; }
.deltas tbody th { text-align: left; font-weight: 600; white-space: normal; }
</style>
