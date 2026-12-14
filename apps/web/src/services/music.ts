import type { Playlist } from './types';
import { isIos } from './pwa';

/** Lien enregistré (https://open.spotify.com/<type>/<id>, normalisé par l'API) → type et id. */
const STORED_LINK = /^https:\/\/open\.spotify\.com\/(\w+)\/(\w+)$/;

export const spotifyKind = (url: string) => STORED_LINK.exec(url)?.[1] ?? 'playlist';

/** URI de l'appli Spotify (spotify:playlist:<id>), qui l'ouvre directement, même depuis l'appli installée sur iPhone. */
export function spotifyUri(url: string): string | null {
  const match = STORED_LINK.exec(url);
  return match ? `spotify:${match[1]}:${match[2]}` : null;
}

const isMobile = () => isIos() || /Android/i.test(navigator.userAgent);
/** Délai au-delà duquel on considère que l'appli Spotify ne s'est pas ouverte. */
const APP_FALLBACK_MS = 1500;

/**
 * Ouvre le lien dans Spotify. Sur téléphone, on passe par l'URI de l'appli (un lien web resterait dans
 * le navigateur de l'appli installée) ; si la page est toujours visible ensuite, l'appli n'est pas là : on ouvre le lecteur web.
 * Sur ordinateur, le lien web suffit (il propose l'appli de bureau).
 */
export function openInSpotify(playlist: Playlist): void {
  const uri = spotifyUri(playlist.url);
  if (!uri || !isMobile()) {
    window.open(playlist.url, '_blank', 'noopener');
    return;
  }
  const fallback = window.setTimeout(() => {
    if (document.visibilityState === 'visible') window.open(playlist.url, '_blank', 'noopener');
  }, APP_FALLBACK_MS);
  document.addEventListener('visibilitychange', () => window.clearTimeout(fallback), { once: true });
  window.location.href = uri;
}
