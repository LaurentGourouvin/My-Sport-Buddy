import { defineStore } from 'pinia';
import { ref, watchEffect } from 'vue';

/** Libellés : theme.<id> dans les traductions. */
export const THEMES = ['cyan', 'orange', 'violet', 'blue-violet'] as const;
export type ThemeId = (typeof THEMES)[number];

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<ThemeId>((localStorage.getItem('theme') as ThemeId) ?? 'cyan');
  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value;
    localStorage.setItem('theme', theme.value);
  });
  return { theme };
});
