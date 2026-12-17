<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { displayDecimal, parseDecimal, sanitizeDecimal } from '../services/decimal';

/**
 * Champ pour un nombre à virgule (poids, charge, mensuration…). Accepte « , » et « . » :
 * un champ `type="number"` refuse la virgule du clavier français sur iPhone et Android.
 * Les attributs (id, placeholder, aria-label, class, @change…) passent à l'<input>.
 */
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
  <input :value="text" type="text" inputmode="decimal" autocomplete="off" @input="onInput" />
</template>
