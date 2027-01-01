'use client';
import { useEffect, useState, useRef } from 'react';
import { Arrow, OrbitMark } from './icons';
import { Gamepad2 } from 'lucide-react';
import { MusicDock } from './music-player';

export function SiteEffects() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    document.documentElement.setAttribute('data-enhanced', 'true');
    return () => {
      observer.disconnect();
      document.documentElement.removeAttribute('data-enhanced');
    };
  }, []);
  return null;
}

export function Navigation({ name }: { name: string }) {
  const menuButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState('');
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const update = () => {
      setScrolled(window.scrollY > 35);
      const current = sections
        .filter((section) => section.getBoundingClientRect().top < innerHeight * 0.35)
        .at(-1);
      setActive(
        window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
          ? '#contact'
          : '#' + current?.id,
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    if (!open) return;
    document.querySelector<HTMLElement>('#main-navigation a')?.focus({ preventScroll: true });
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  function toggleMotion() {
    const next = !paused;
    setPaused(next);
    document.documentElement.dataset.motion = next ? 'paused' : 'running';
  }
  return (
    <header
      className={'site-header' + (scrolled || open ? ' solid' : '')}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <a className="wordmark" href="#top" onClick={() => setOpen(false)} aria-label={`${name}, back to top`}>
        <OrbitMark />
        bouya<span>.</span>
      </a>
      <nav
        aria-label="Main navigation"
        className={open ? 'navigation is-open' : 'navigation'}
        id="main-navigation"
      >
        {[
          ['#work', 'Work'],
          ['#about', 'About'],
          ['#learning', 'Learning'],
          ['#offscreen', 'Off screen'],
          ['#contact', 'Say hi'],
        ].map(([href, label]) => (
          <a
            key={href}
            aria-current={active === href ? 'location' : undefined}
            href={href}
            onClick={() => setOpen(false)}
          >
            {label}
            {href === '#contact' && <Arrow diagonal />}
          </a>
        ))}
      </nav>
      <div className="header-controls">
        <a className="arcade-link" aria-label="Play Bouya Bay" title="Play Bouya Bay" href="/play">
          <Gamepad2 size={19} /><span>Play</span>
        </a>
        <MusicDock />
        <button
          className="motion-toggle"
          onClick={toggleMotion}
          aria-pressed={paused}
          title={paused ? 'Resume animations' : 'Pause animations'}
          aria-label={paused ? 'Resume animations' : 'Pause animations'}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            {paused ? <path d="m5 3 8 5-8 5V3Z" /> : <path d="M5 3v10M11 3v10" />}
          </svg>
        </button>
        <button
          ref={menuButton}
          className="menu-toggle"
          aria-controls="main-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
          <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      </div>
    </header>
  );
}

export function CopyDiscord({ username }: { username: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 3000);
    return () => clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(username);
      setState('copied');
    } catch {
      setState('failed');
    }
  }
  return (
    <div className="discord-contact">
      <button className="social-row" onClick={copy}>
        <span className="social-name">Discord</span>
        <span className="social-handle">{username}</span>
        <span className="copy-label">{state === 'copied' ? 'Copied ✓' : 'Copy ↗'}</span>
      </button>
      <span className="sr-only" role="status">
        {state === 'copied' ? 'Discord username copied to clipboard.' : ''}
      </span>
      {state === 'failed' && (
        <p className="copy-fallback" role="status">
          Select and copy: <code>{username}</code>
        </p>
      )}
    </div>
  );
}
