'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { backgroundMusic } from '@/lib/profile';
import type { PublicProfile } from '@/lib/profile-core';
import type { Track } from '@/lib/spotify';
import { Arrow, SpotifyIcon } from './icons';

type MusicState = {
  playing: boolean;
  buffering: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  ready: boolean;
  error: string;
  toggle: () => Promise<void>;
  toggleMute: () => void;
  changeVolume: (volume: number) => void;
  seek: (time: number) => void;
};
const MusicContext = createContext<MusicState | null>(null);
const VOLUME_KEY = 'bouya.music.volume';
function useMusic() {
  const music = useContext(MusicContext);
  if (!music) throw new Error('Music controls require MusicProvider');
  return music;
}
function timeLabel(value: number) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="m7 3 14 9-14 9V3Z" />}
    </svg>
  );
}
function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-4v14l-5-4H4V9Z" />
      {muted ? (
        <path d="m17 9 5 6m0-6-5 6" />
      ) : (
        <>
          <path d="M17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14" />
        </>
      )}
    </svg>
  );
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState<number>(backgroundMusic.defaultVolume);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(backgroundMusic.durationSeconds);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let initialVolume: number = backgroundMusic.defaultVolume;
    try {
      const stored = window.localStorage.getItem(VOLUME_KEY);
      const value = stored === null ? NaN : Number(stored);
      if (Number.isFinite(value) && value >= 0 && value <= 1) initialVolume = value;
    } catch {
      /* The player also works when storage is unavailable. */
    }
    if (audio.current) audio.current.volume = initialVolume;
    setVolume(initialVolume);
  }, []);

  const toggle = useCallback(async () => {
    const element = audio.current;
    if (!element) return;
    if (!element.paused) {
      element.pause();
      return;
    }
    setError('');
    setBuffering(true);
    try {
      await element.play();
    } catch (cause) {
      setPlaying(false);
      setBuffering(false);
      if (cause instanceof DOMException && cause.name === 'AbortError') return;
      setError(
        cause instanceof DOMException && cause.name === 'NotAllowedError'
          ? 'Tap play again to start the music.'
          : 'Music couldn’t be loaded. Try again.',
      );
    }
  }, []);

  const changeVolume = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(1, value));
    if (audio.current) {
      audio.current.volume = next;
      if (next > 0) audio.current.muted = false;
    }
    setVolume(next);
    if (next > 0) setMuted(false);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(next));
    } catch {
      /* Optional preference only. */
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (!audio.current) return;
    if (volume === 0) {
      changeVolume(backgroundMusic.defaultVolume);
      return;
    }
    audio.current.muted = !audio.current.muted;
    setMuted(audio.current.muted);
  }, [volume, changeVolume]);

  const seek = useCallback((value: number) => {
    const element = audio.current;
    if (!element || !Number.isFinite(element.duration) || !Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(element.duration, value));
    element.currentTime = next;
    setCurrentTime(next);
  }, []);

  return (
    <MusicContext.Provider
      value={{
        playing,
        buffering,
        muted: muted || volume === 0,
        volume,
        currentTime,
        duration,
        ready,
        error,
        toggle,
        toggleMute,
        changeVolume,
        seek,
      }}
    >
      {children}
      <audio
        ref={audio}
        data-testid="background-audio"
        src={backgroundMusic.src}
        preload="none"
        loop
        hidden
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPlaying={() => {
          setBuffering(false);
          setError('');
        }}
        onPause={() => {
          setPlaying(false);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          if (Number.isFinite(value)) {
            setDuration(value);
            setReady(true);
          }
        }}
        onError={() => {
          setPlaying(false);
          setBuffering(false);
          setError('Music couldn’t be loaded. Try again.');
        }}
      />

      <noscript>
        <style>{'.music-dock,.track-player-controls{display:none!important}'}</style>
      </noscript>
    </MusicContext.Provider>
  );
}

function PlayButton({ className = '' }: { className?: string }) {
  const music = useMusic();
  return (
    <button
      className={`music-play ${className}`}
      onClick={music.toggle}
      aria-label={music.playing ? 'Pause background music' : 'Play background music'}
      aria-pressed={music.playing}
    >
      <PlayIcon playing={music.playing} />
    </button>
  );
}
function VolumeControl() {
  const music = useMusic();
  return (
    <label className="music-volume">
      <span className="mono">
        VOLUME <span>{music.muted ? 'MUTED' : `${Math.round(music.volume * 100)}%`}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={music.volume}
        onChange={(event) => music.changeVolume(Number(event.target.value))}
        aria-label="Background music volume"
        aria-valuetext={`${Math.round(music.volume * 100)} percent${music.muted ? ', muted' : ''}`}
      />
    </label>
  );
}
export function MusicDock() {
  const music = useMusic();
  return (
    <div
      className={`music-dock${music.playing ? ' music-is-playing' : ''}`}
      role="region"
      aria-label="Background music controls"
    >
      <button
        onClick={music.toggle}
        aria-label={music.playing ? 'Pause background music' : 'Play background music'}
        aria-pressed={music.playing}
        className="sound-toggle"
      >
        <span className="music-equalizer" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>
          {music.error
            ? 'MUSIC UNAVAILABLE'
            : music.buffering
              ? 'Loading'
              : music.playing
                ? 'Sound on'
                : 'Sound off'}
        </span>
      </button>
      {music.playing && (
        <button
          className="music-mute"
          onClick={music.toggleMute}
          aria-label={music.muted ? 'Unmute background music' : 'Mute background music'}
          aria-pressed={music.muted}
        >
          <VolumeIcon muted={music.muted} />
        </button>
      )}
      <span className="sr-only" role="status">
        {music.error}
      </span>
    </div>
  );
}

export function MusicSection({ tracks, profile }: { tracks: Track[]; profile: PublicProfile }) {
  const music = useMusic();
  return (
    <div className="spotify-block music-section reveal" id="listening">
      <div className="mini-heading">
        <span className="mono">THE SOUNDTRACK</span>
        <SpotifyIcon />
      </div>
      <div className={`record-art${music.playing ? ' record-is-playing' : ''}`} aria-hidden="true">
        <div className="record-disc">
          <div className="record-label">
            b.<span>SIDE A</span>
          </div>
        </div>
        <span className="record-sleeve">
          Aria
          <br />
          <em>Math</em>
        </span>
      </div>

      <div className="track-player-controls" role="group" aria-label="Background track player">
        <div className="track-player-main">
          <PlayButton />
          <div>
            <span className="mono">ON THIS PAGE</span>
            <strong>{backgroundMusic.title}</strong>
            <span>
              {backgroundMusic.artist} · {backgroundMusic.version}
            </span>
          </div>
          <span className="track-loop mono" title="The uploaded track repeats" aria-label="Repeats">
            LOOP
          </span>
        </div>
        <label className="music-seek">
          <span className="sr-only">Music playback position</span>
          <input
            type="range"
            min="0"
            max={music.duration}
            step="1"
            value={Math.min(music.currentTime, music.duration)}
            disabled={!music.ready}
            onChange={(event) => music.seek(Number(event.target.value))}
            aria-valuetext={`${timeLabel(music.currentTime)} of ${timeLabel(music.duration)}`}
          />
        </label>
        <div className="track-player-time mono" aria-hidden="true">
          <span>{timeLabel(music.currentTime)}</span>
          <span>{timeLabel(music.duration)}</span>
        </div>
        <VolumeControl />
        {music.error && (
          <p className="music-error" role="status">
            {music.error}
          </p>
        )}
      </div>
      <noscript>
        <div className="music-native">
          <p>
            {backgroundMusic.artist} — {backgroundMusic.title}
          </p>
          <audio controls preload="none" loop src={backgroundMusic.src}>
            Your browser doesn’t support audio playback.
          </audio>
        </div>
      </noscript>
      <div className="playlist-card">
        <span className="mono">MY SPOTIFY PLAYLIST</span>
        <h4>{profile.spotifyPlaylist.title}</h4>
        <a
          className="spotify-link"
          href={profile.spotifyPlaylist.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <SpotifyIcon />
          <span>Open playlist in Spotify</span>
          <Arrow diagonal />
        </a>
        {profile.spotify && (
          <a
            className="spotify-profile text-link"
            href={profile.spotify}
            target="_blank"
            rel="noopener noreferrer"
          >
            Find me on Spotify <Arrow diagonal />
          </a>
        )}
      </div>
      {tracks.length > 0 && (
        <div className="top-tracks">
          <span className="mono">MY TOP TRACKS / LAST 4 WEEKS</span>
          <ol>
            {tracks.map((track, index) => (
              <li key={track.id}>
                <span className="mono">0{index + 1}</span>
                <a href={track.url} target="_blank" rel="noopener noreferrer">
                  <strong>{track.title}</strong>
                  <small>{track.artists}</small>
                  <Arrow diagonal />
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
