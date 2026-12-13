/** Langues de l'appli. Le français est la langue source des contenus ; en et it sont des traductions. */
export const LOCALES = ['fr', 'en', 'it'] as const;
export type Locale = (typeof LOCALES)[number];
export type TranslatedLocale = Exclude<Locale, 'fr'>;
export const DEFAULT_LOCALE: Locale = 'fr';

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Langue la mieux classée d'un en-tête Accept-Language parmi celles de l'appli (« en-US,en;q=0.9 » → en). */
export function parseLocale(header: string | string[] | undefined): Locale {
  const value = Array.isArray(header) ? header.join(',') : (header ?? '');
  const ranked = value
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q.slice(2)) : 1 };
    })
    .filter((t) => t.lang && t.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.map((t) => t.lang).find(isLocale) ?? DEFAULT_LOCALE;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Applique une traduction à un contenu source :
 * - textes et listes de textes remplacés (une liste seulement si elle a la même longueur) ;
 * - objets fusionnés clé par clé, listes d'objets élément par élément ;
 * - tout ce que la traduction ne fournit pas (ids, nombres, clés absentes) reste celui de la source.
 */
export function applyOverlay<T>(base: T, overlay: unknown): T {
  if (overlay === undefined || overlay === null) return base;
  if (Array.isArray(base)) return overlayArray(base, overlay) as T;
  if (isPlainObject(base)) return overlayObject(base, overlay) as T;
  return (typeof overlay === typeof base ? overlay : base) as T;
}

function overlayArray(base: unknown[], overlay: unknown): unknown[] {
  if (!Array.isArray(overlay)) return base;
  if (base.every((x) => typeof x === 'string')) return overlay.length === base.length ? overlay : base;
  return base.map((item, i) => applyOverlay(item, overlay[i]));
}

function overlayObject(base: Record<string, unknown>, overlay: unknown): Record<string, unknown> {
  if (!isPlainObject(overlay)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(overlay)) if (key in out) out[key] = applyOverlay(out[key], overlay[key]);
  return out;
}
