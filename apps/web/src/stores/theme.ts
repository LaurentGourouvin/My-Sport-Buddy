import { defineStore } from 'pinia';
import { ref, watchEffect } from 'vue';

/** Couleurs, communes aux deux designs. Libellés : theme.<id> dans les traductions. */
export const THEMES = ['cyan', 'orange', 'violet', 'lime', 'blue-violet'] as const;
export type ThemeId = (typeof THEMES)[number];

/** Designs (forme, typographie, animations). Libellés : design.<id>.title|desc. */
export const DESIGNS = ['legacy', 'modern'] as const;
export type DesignId = (typeof DESIGNS)[number];

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const value = localStorage.getItem(key);
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<ThemeId>(stored('theme', THEMES, 'cyan'));
  const design = ref<DesignId>(stored('design', DESIGNS, 'legacy'));
  watchEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme.value;
    root.dataset.design = design.value;
    localStorage.setItem('theme', theme.value);
    localStorage.setItem('design', design.value);
    // Barre d'état du téléphone (appli installée) : même couleur que le fond, clair ou sombre.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
  });
  return { theme, design };
});
