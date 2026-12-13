<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ArrowLeft } from '@lucide/vue';
import { useRouter } from 'vue-router';

/** Revient à la page précédente de l'app ; sinon (lien direct, rechargement) va vers `fallback`. */
const props = withDefaults(defineProps<{ fallback?: string; label?: string }>(), { fallback: '/', label: undefined });
const { t } = useI18n();
const router = useRouter();

function goBack() {
  if (window.history.state?.back) router.back();
  else router.push(props.fallback);
}
</script>

<template>
  <button type="button" class="back" @click="goBack"><ArrowLeft :size="18" /> {{ label ?? t('common.back') }}</button>
</template>

<style scoped>
.back {
  display: inline-flex; align-items: center; gap: 0.35rem; min-height: 40px; padding: 0 0.85rem 0 0.6rem; margin-bottom: 0.9rem;
  border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text);
  font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer;
}
.back:hover { border-color: var(--accent); color: var(--accent-text); }
</style>
