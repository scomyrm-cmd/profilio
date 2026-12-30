import type { CSSProperties } from 'react';
export function Arrow({ diagonal = false, className = '' }: { diagonal?: boolean; className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h16m-6-6 6 6-6 6'} />
    </svg>
  );
}
export function Asterisk({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M50 5v90M11 27l78 46M11 73l78-46" stroke="currentColor" strokeWidth="17" />
    </svg>
  );
}
export function SpotifyIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="11" />
      <g fill="none" stroke="var(--spotify-icon-line, #20221f)" strokeLinecap="round">
        <path d="M6 9c4-1 8-.6 12 1" strokeWidth="1.9" />
        <path d="M7 12.5c3-1 6-.6 9 1" strokeWidth="1.7" />
        <path d="M8 16c2-.5 4-.4 6 .7" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function OrbitMark() {
  return (
    <svg viewBox="0 0 44 44" width="40" height="40" fill="none" aria-hidden="true">
      <ellipse
        cx="22"
        cy="22"
        rx="23"
        ry="8.5"
        stroke="currentColor"
        strokeWidth="1.5"
        transform="rotate(-36 22 22)"
      />
      <path
        fill="currentColor"
        d="M22 3C23 18 26 21 39 22C26 23 23 26 22 41C21 26 18 23 5 22C18 21 21 18 22 3Z"
      />
      <circle cx="35" cy="8" r="2.6" fill="currentColor" />
    </svg>
  );
}
