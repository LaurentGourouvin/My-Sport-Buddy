import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_PLAYLISTS, parseSpotifyLink, sanitizePlaylists } from './music';

const ID = '37i9dQZF1DX76Wlfdnj7AP';

test('parseSpotifyLink reads web links, localized links and app URIs', () => {
  assert.deepEqual(parseSpotifyLink(`https://open.spotify.com/playlist/${ID}?si=abc123`), { kind: 'playlist', id: ID });
  assert.deepEqual(parseSpotifyLink(`  https://open.spotify.com/intl-fr/album/${ID}  `), { kind: 'album', id: ID });
  assert.deepEqual(parseSpotifyLink(`spotify:playlist:${ID}`), { kind: 'playlist', id: ID });
});

test('parseSpotifyLink rejects other sites and malformed ids', () => {
  assert.equal(parseSpotifyLink(`https://evil.example/playlist/${ID}`), null);
  assert.equal(parseSpotifyLink(`https://open.spotify.com.evil.example/playlist/${ID}`), null);
  assert.equal(parseSpotifyLink('https://open.spotify.com/playlist/short'), null);
  assert.equal(parseSpotifyLink(`https://open.spotify.com/user/${ID}`), null);
  assert.equal(parseSpotifyLink(`javascript:alert(1)//open.spotify.com/playlist/${ID}`), null);
});

test('sanitizePlaylists normalizes, trims, dedupes and caps the list', () => {
  const list = sanitizePlaylists([
    { name: '  Push day  ', url: `https://open.spotify.com/playlist/${ID}?si=x` },
    { name: 'Doublon', url: `spotify:playlist:${ID}` },
    { name: 'Pas Spotify', url: 'https://www.deezer.com/playlist/1' },
    { name: 42, url: `https://open.spotify.com/album/${ID}` },
    null,
  ]);
  assert.deepEqual(list, [
    { name: 'Push day', url: `https://open.spotify.com/playlist/${ID}` },
    { name: '', url: `https://open.spotify.com/album/${ID}` },
  ]);
  const many = Array.from({ length: 20 }, (_, i) => ({ name: `P${i}`, url: `spotify:track:${String(i).padStart(22, 'a')}` }));
  assert.equal(sanitizePlaylists(many).length, MAX_PLAYLISTS);
});
