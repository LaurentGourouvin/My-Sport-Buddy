import { defineStore } from 'pinia';
import { ref, watchEffect } from 'vue';

export const THEMES = [
  { id: 'cyan', label: 'Noir / Cyan' },
  { id: 'orange', label: 'Noir / Orange' },
  { id: 'violet', label: 'Noir / Violet' },
  { id: 'blue-violet', label: 'Bleu / Violet' },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<ThemeId>((localStorage.getItem('theme') as ThemeId) ?? 'cyan');
  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value;
    localStorage.setItem('theme', theme.value);
  });
  return { theme };
});
