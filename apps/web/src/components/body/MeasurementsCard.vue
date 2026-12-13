<script setup lang="ts">
import { Ruler, Trash2 } from '@lucide/vue';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate, formatNumber } from '../../i18n';
import { isoDate } from '../../services/schedule';
import { MEASUREMENT_KEYS, type MeasurementKey, type MeasurementValues } from '../../services/types';
import { useBodyStore } from '../../stores/body';

/** Saisie des mensurations (toutes facultatives) et dernières saisies. */
const { t } = useI18n();
const store = useBodyStore();
const date = ref(isoDate(new Date()));
const form = reactive<Partial<Record<MeasurementKey, number | ''>>>({});
const saving = ref(false);
const error = ref('');
const showAll = ref(false);

/** Dernière valeur connue de chaque mensuration, en indication dans les champs. */
const last = computed(() => {
  const values: MeasurementValues = {};
  for (const m of [...store.measurements].reverse()) Object.assign(values, m.values);
  return values;
});
const filled = computed(() =>
  Object.fromEntries(Object.entries(form).filter((e): e is [MeasurementKey, number] => typeof e[1] === 'number' && e[1] > 0)) as MeasurementValues,
);
const entries = computed(() => (showAll.value ? store.measurements : store.measurements.slice(0, 5)));

async function save() {
  if (!Object.keys(filled.value).length) return;
  saving.value = true;
  error.value = '';
  try {
    await store.addMeasurements(date.value, filled.value);
    for (const key of MEASUREMENT_KEYS) delete form[key];
  } catch {
    error.value = t('common.errSave');
  } finally {
    saving.value = false;
  }
}
async function remove(id: string, day: string) {
  if (window.confirm(t('body.confirmDeleteMeasure', { date: formatDate(day) }))) await store.removeMeasurement(id);
}
const cm = (n: number) => t('body.unit.cm', { n: formatNumber(n) });
</script>

<template>
  <section class="card">
    <div class="card-title"><Ruler :size="18" /><h2>{{ t('body.measureTitle') }}</h2></div>
    <p class="small muted">{{ t('body.measureTip') }}</p>
    <details class="how">
      <summary class="small">{{ t('body.howTo') }}</summary>
      <dl>
        <template v-for="k in MEASUREMENT_KEYS" :key="k">
          <dt>{{ t(`body.measure.${k}`) }}</dt>
          <dd class="muted">{{ t(`body.how.${k}`) }}</dd>
        </template>
      </dl>
    </details>

    <form class="form" @submit.prevent="save">
      <div class="full">
        <label for="measure-date">{{ t('progress.date') }}</label>
        <input id="measure-date" v-model="date" type="date" :max="isoDate(new Date())" />
      </div>
      <div v-for="k in MEASUREMENT_KEYS" :key="k">
        <label :for="`measure-${k}`">{{ t(`body.measure.${k}`) }}</label>
        <input
          :id="`measure-${k}`" v-model.number="form[k]" type="number" min="10" max="300" step="0.1" inputmode="decimal"
          :placeholder="last[k] ? formatNumber(last[k]) : 'cm'"
        />
      </div>
      <p v-if="error" class="notice small full" role="alert">{{ error }}</p>
      <button class="btn btn-block full" type="submit" :disabled="saving || !Object.keys(filled).length">{{ t('common.save') }}</button>
    </form>

    <ul v-if="entries.length" class="entries">
      <li v-for="m in entries" :key="m.id">
        <div class="entry-head">
          <strong>{{ formatDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' }) }}</strong>
          <button class="icon-btn" :aria-label="t('body.deleteMeasure', { date: formatDate(m.date) })" @click="remove(m.id, m.date)"><Trash2 :size="16" /></button>
        </div>
        <div class="chips">
          <span v-for="k in MEASUREMENT_KEYS.filter((key) => m.values[key] !== undefined)" :key="k" class="chip">
            {{ t(`body.measure.${k}`) }} <strong>{{ cm(m.values[k] as number) }}</strong>
          </span>
        </div>
      </li>
    </ul>
    <button v-if="store.measurements.length > 5" type="button" class="btn btn-ghost btn-sm more" @click="showAll = !showAll">
      {{ showAll ? t('body.showLess') : t('body.showAll', { n: store.measurements.length }) }}
    </button>
  </section>
</template>

<style scoped>
.how { margin: 0.5rem 0 0.9rem; }
.how summary { cursor: pointer; color: var(--accent-text); font-weight: 600; }
.how dl { margin: 0.6rem 0 0; display: grid; gap: 0.15rem 0.75rem; font-size: 0.85rem; }
.how dt { font-weight: 600; }
.how dd { margin: 0 0 0.4rem; }
@media (min-width: 720px) { .how dl { grid-template-columns: max-content 1fr; } .how dd { margin: 0; } }
.form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
.form .full { grid-column: 1 / -1; }
@media (min-width: 720px) { .form { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.entries { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: 0.5rem; }
.entries li { padding: 0.7rem; border-radius: 12px; background: var(--bg); border: 1px solid var(--border); }
.entry-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
.entry-head .icon-btn { width: 34px; height: 34px; }
.chips { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.more { margin-top: 0.75rem; }
</style>
