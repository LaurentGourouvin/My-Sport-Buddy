import { createI18n } from 'vue-i18n';
import fr from '../locales/fr.json';

export const LOCALES = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
] as const;
export type Locale = (typeof LOCALES)[number]['code'];

const STORAGE_KEY = 'reprise.locale';
const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.code === v);

/** Langue enregistrée, sinon celle du navigateur si elle est proposée, sinon le français. */
function initialLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isLocale(stored)) return stored;
  const browser = navigator.language.slice(0, 2);
  return isLocale(browser) ? browser : 'fr';
}

/** « 0 série, 1 série, 2 séries » en français et en italien ; anglais : 0 et 2+ au pluriel. */
const twoForms = (zeroIsSingular: boolean) => (choice: number, choicesLength: number) => {
  if (choicesLength !== 2) return Math.min(Math.abs(choice), choicesLength - 1);
  return Math.abs(choice) >= 2 || (!zeroIsSingular && choice === 0) ? 1 : 0;
};

export const i18n = createI18n({
  legacy: false,
  locale: 'fr',
  fallbackLocale: 'fr',
  messages: { fr } as Record<Locale, typeof fr>,
  pluralRules: { fr: twoForms(true), it: twoForms(false), en: twoForms(false) },
});

export const currentLocale = (): Locale => i18n.global.locale.value as Locale;

/** Langues chargées à la demande (le français est déjà dans le bundle). */
const LAZY: Record<Locale, () => Promise<{ default: typeof fr }>> = {
  fr: async () => ({ default: fr }),
  en: () => import('../locales/en.json'),
  it: () => import('../locales/it.json'),
};

/** Charge le fichier de la langue (une seule fois) puis bascule l'interface. */
export async function setLocale(locale: Locale): Promise<void> {
  if (!i18n.global.availableLocales.includes(locale)) {
    const messages = await LAZY[locale]();
    i18n.global.setLocaleMessage(locale, messages.default);
  }
  i18n.global.locale.value = locale;
  document.documentElement.lang = locale;
  localStorage.setItem(STORAGE_KEY, locale);
}

export const initI18n = () => setLocale(initialLocale());

/** Formats dépendant de la langue courante. */
/** Une date seule (YYYY-MM-DD) est lue à midi pour ne jamais changer de jour avec le fuseau. */
function toDate(date: string | Date): Date {
  if (date instanceof Date) return date;
  return new Date(date.length === 10 ? `${date}T12:00:00` : date);
}
export const formatDate = (date: string | Date, options: Intl.DateTimeFormatOptions = {}) =>
  toDate(date).toLocaleDateString(currentLocale(), options);
export const formatNumber = (n: number, maximumFractionDigits = 1) => n.toLocaleString(currentLocale(), { maximumFractionDigits });
