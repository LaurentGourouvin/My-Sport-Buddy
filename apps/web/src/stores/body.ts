import { defineStore } from 'pinia';
import { ref } from 'vue';
import * as body from '../services/body';
import type { BodyComparison, BodyMeasurement, MeasurementValues, PhotoPose, ProgressPhoto } from '../services/types';

/** Mensurations et photos de progression, avec la comparaison avant / après entre deux mois. */
export const useBodyStore = defineStore('body', () => {
  const measurements = ref<BodyMeasurement[]>([]);
  const photos = ref<ProgressPhoto[]>([]);
  const months = ref<string[]>([]);
  const comparison = ref<BodyComparison | null>(null);
  const loaded = ref(false);

  async function load() {
    ({ measurements: measurements.value, photos: photos.value, months: months.value } = await body.fetchBody());
    loaded.value = true;
  }
  async function compare(from?: string, to?: string) {
    comparison.value = await body.fetchComparison(from, to);
  }
  /** Après un ajout ou une suppression : recharge tout en gardant les mois choisis s'ils existent encore. */
  async function refresh() {
    await load();
    const keep = (m?: string) => (m && months.value.includes(m) ? m : undefined);
    await compare(keep(comparison.value?.from), keep(comparison.value?.to));
  }
  async function addMeasurements(date: string, values: MeasurementValues) {
    await body.saveMeasurements(date, values);
    await refresh();
  }
  async function removeMeasurement(id: string) {
    await body.deleteMeasurement(id);
    await refresh();
  }
  async function addPhoto(date: string, pose: PhotoPose, file: File) {
    await body.uploadPhoto(date, pose, await body.prepareImage(file));
    await refresh();
  }
  async function removePhoto(id: string) {
    await body.deletePhoto(id);
    await refresh();
  }

  return { measurements, photos, months, comparison, loaded, load, compare, addMeasurements, removeMeasurement, addPhoto, removePhoto };
});
