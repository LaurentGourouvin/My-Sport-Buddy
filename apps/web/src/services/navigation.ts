/** Entrées du menu principal, dans l'ordre d'affichage (libellés : nav.<id>). */
export const NAV_LINKS = [
  { to: '/', id: 'home' },
  { to: '/calendrier', id: 'calendar' },
  { to: '/programme', id: 'programs' },
  { to: '/exercices', id: 'exercises' },
  { to: '/nutrition', id: 'nutrition' },
  { to: '/progression', id: 'progress' },
  { to: '/reglages', id: 'settings' },
] as const;

export type NavId = (typeof NAV_LINKS)[number]['id'];

/** Lien du menu actif pour un chemin (l'accueil seulement sur « / »). */
export function isNavActive(link: string, path: string): boolean {
  return link === '/' ? path === '/' : path === link || path.startsWith(`${link}/`);
}

export type PageTransition = 'page-forward' | 'page-back' | 'page-fade';

function depth(path: string): number {
  return path.split('/').filter(Boolean).length;
}

function navIndex(path: string): number {
  return NAV_LINKS.findIndex((l) => isNavActive(l.to, path));
}

/**
 * Sens de l'animation entre deux pages (design Moderne) :
 * entre deux onglets, selon leur ordre dans le menu ; dans une section, vers l'avant quand on descend
 * (liste → détail), vers l'arrière quand on remonte ; sinon un simple fondu.
 */
export function pageTransition(from: string, to: string): PageTransition {
  const a = navIndex(from);
  const b = navIndex(to);
  if (a >= 0 && b >= 0 && a !== b) return b > a ? 'page-forward' : 'page-back';
  const d = depth(to) - depth(from);
  if (d > 0) return 'page-forward';
  if (d < 0) return 'page-back';
  return 'page-fade';
}

/** Le téléphone demande moins d'animations (réglage d'accessibilité). */
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Les changements de page sont animés : design Moderne, sauf si moins d'animations est demandé. */
export function pageTransitionsEnabled(): boolean {
  return document.documentElement.dataset.design === 'modern' && !reducedMotion.matches;
}
