import 'server-only';
import {profile} from './profile';
export type Track = {id: string; title: string; artists: string; url: string};
export type SpotifyData = {available: boolean; tracks: Track[]};

// Metadata only. Secrets and Spotify tokens never leave the server.
export async function getSpotifyTracks(expectedUserId = profile.spotifyUserId): Promise<SpotifyData> {
  const {SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh} = process.env;
  if (!id || !secret || !refresh || !expectedUserId) return {available: false, tracks: []};
  try {
    const auth = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`},
      body: new URLSearchParams({grant_type: 'refresh_token', refresh_token: refresh}), cache: 'no-store', signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return {available: false, tracks: []};
    const token = await auth.json();
    if (typeof token.access_token !== 'string') return {available: false, tracks: []};
    const headers = {Authorization: `Bearer ${token.access_token}`};
    const me = await fetch('https://api.spotify.com/v1/me', {headers, cache: 'no-store', signal: AbortSignal.timeout(8000)});
    if (!me.ok || (await me.json()).id !== expectedUserId) return {available: false, tracks: []};
    const response = await fetch('https://api.spotify.com/v1/me/top/tracks?time_range=short_term&limit=5', {
      headers, next: {revalidate: 3600}, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return {available: false, tracks: []};
    const data = await response.json();
    if (!Array.isArray(data.items)) return {available: false, tracks: []};
    const tracks = data.items.filter((track: {id?: string; name?: string}) => typeof track.id === 'string' && /^[a-zA-Z0-9]{22}$/.test(track.id) && typeof track.name === 'string')
      .map((track: {id: string; name: string; artists?: {name: string}[]}) => ({id: track.id, title: track.name, artists: track.artists?.map(a => a.name).join(', ') ?? '', url: `https://open.spotify.com/track/${track.id}`}));
    return {available: true, tracks};
  } catch {return {available: false, tracks: []};}
}
