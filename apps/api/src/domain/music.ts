/** Musique : liens Spotify enregistrés dans le profil, ouverts dans l'appli Spotify pendant la séance. */

export const SPOTIFY_KINDS = ['playlist', 'album', 'artist', 'show', 'track', 'episode'] as const;
export type SpotifyKind = (typeof SPOTIFY_KINDS)[number];

export interface Playlist {
  /** Nom choisi par l'utilisateur ; vide = le client affiche un nom par défaut. */
  name: string;
  /** Lien normalisé : https://open.spotify.com/<type>/<id>. */
  url: string;
}

export const MAX_PLAYLISTS = 12;
export const MAX_PLAYLIST_NAME = 60;

const KIND = SPOTIFY_KINDS.join('|');
/** Lien web (avec ou sans préfixe de langue « intl-fr », avec ou sans paramètres ?si=…). */
const WEB_LINK = new RegExp(`^https?://open\\.spotify\\.com/(?:intl-[a-z]{2}(?:-[a-z]{2})?/)?(?:embed/)?(${KIND})/([A-Za-z0-9]{22})(?:[/?#].*)?$`, 'i');
/** URI de l'appli : spotify:playlist:<id>. */
const APP_URI = new RegExp(`^spotify:(${KIND}):([A-Za-z0-9]{22})$`, 'i');

/** Type et id d'un lien Spotify (web ou URI), null si ce n'en est pas un. */
export function parseSpotifyLink(input: string): { kind: SpotifyKind; id: string } | null {
  const match = WEB_LINK.exec(input.trim()) ?? APP_URI.exec(input.trim());
  return match ? { kind: match[1].toLowerCase() as SpotifyKind, id: match[2] } : null;
}

/** Garde les liens Spotify reconnus, normalisés, sans doublon, 12 au plus. */
export function sanitizePlaylists(list: readonly unknown[]): Playlist[] {
  const seen = new Set<string>();
  const result: Playlist[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const { name, url } = item as Record<string, unknown>;
    const link = typeof url === 'string' ? parseSpotifyLink(url) : null;
    if (!link) continue;
    const normalized = `https://open.spotify.com/${link.kind}/${link.id}`;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push({ name: typeof name === 'string' ? name.trim().slice(0, MAX_PLAYLIST_NAME) : '', url: normalized });
  }
  return result.slice(0, MAX_PLAYLISTS);
}
