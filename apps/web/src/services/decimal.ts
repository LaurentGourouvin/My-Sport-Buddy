/**
 * Saisie des nombres à virgule (poids, charges, mensurations…).
 * Les claviers des téléphones en français ou en italien proposent une virgule, en anglais un point :
 * les deux sont acceptés, et la valeur est toujours un nombre JavaScript (point).
 */

/** Garde les chiffres et un seul séparateur décimal (le premier tapé, virgule ou point). */
export function sanitizeDecimal(text: string): string {
  const cleaned = text.replace(/[^\d.,]/g, '');
  const sep = cleaned.search(/[.,]/);
  if (sep < 0) return cleaned;
  return cleaned.slice(0, sep + 1) + cleaned.slice(sep + 1).replace(/[.,]/g, '');
}

/** « 72,5 » ou « 72.5 » → 72.5 ; vide ou illisible → null. */
export function parseDecimal(text: string): number | null {
  const normalized = sanitizeDecimal(text).replace(',', '.');
  if (!/\d/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** Nombre affiché avec le séparateur de la langue (« 72,5 » en français), sans séparateur de milliers. */
export function displayDecimal(value: number | null | undefined, locale: string): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const sep = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.';
  return String(value).replace('.', sep);
}
