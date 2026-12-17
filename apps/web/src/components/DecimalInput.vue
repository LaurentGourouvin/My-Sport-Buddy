<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { displayDecimal, parseDecimal, sanitizeDecimal } from '../services/decimal';

/**
 * Champ pour un nombre à virgule (poids, charge, mensuration…). Accepte « , » et « . » :
 * un champ `type="number"` refuse la virgule du clavier français sur iPhone et Android.
 * Les attributs (placeholder, aria-label, class, @change…) passent à l'<input>. `id` relie le <label> ;
 * sans lui, un id unique est posé (le champ est alors nommé par son aria-label).
 */
const props = defineProps<{ id?: string }>();
const autoId = useId();
const inputId = computed(() => props.id ?? autoId);
const model = defineModel<number | null>({ default: null });
const { locale } = useI18n();
const text = ref(displayDecimal(model.value, locale.value));

// Valeur changée ailleurs (objectif repris, champ vidé après l'envoi…) : on l'affiche,
// sans réécrire ce qui est en cours de saisie (« 72, » vaut déjà 72).
watch(model, (value) => {
  if (value !== parseDecimal(text.value)) text.value = displayDecimal(value, locale.value);
});

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const clean = sanitizeDecimal(input.value);
  if (clean !== input.value) input.value = clean;
  text.value = clean;
  model.value = parseDecimal(clean);
}
</script>

<template>
  <input :id="inputId" :value="text" type="text" inputmode="decimal" autocomplete="off" @input="onInput" />
</template>
