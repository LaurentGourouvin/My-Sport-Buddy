import { useI18n } from 'vue-i18n';
import { spotifyKind } from '../services/music';
import type { Playlist } from '../services/types';

/** Nom affiché d'un lien Spotify : celui choisi, sinon « Playlist 2 », « Album 3 »… */
export function usePlaylistLabel() {
  const { t } = useI18n();
  return (playlist: Playlist, index: number) =>
    playlist.name || t('music.untitled', { kind: t(`music.kind.${spotifyKind(playlist.url)}`), n: index + 1 });
}
