'use client';
import {useEffect, useState} from 'react';
import {Arrow} from './icons';

export function SiteEffects() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {if (entry.isIntersecting) {entry.target.setAttribute('data-visible', 'true'); observer.unobserve(entry.target);}});
    }, {threshold: .08});
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    document.documentElement.setAttribute('data-enhanced', 'true');
    return () => {observer.disconnect(); document.documentElement.removeAttribute('data-enhanced');};
  }, []);
  return null;
}

export function Navigation({name}: {name: string}) {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {if (event.key === 'Escape') setOpen(false);};
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  function toggleMotion() {
    const next = !paused;
    setPaused(next);
    document.documentElement.dataset.motion = next ? 'paused' : 'running';
  }
  return <header className="site-header">
    <a className="wordmark" href="#top" aria-label={`${name}, back to top`}>b<span>®</span><span className="wordmark-label">BOUYA<br/>PERSONAL SPACE</span></a>
    <nav aria-label="Main navigation" className={open ? 'navigation is-open' : 'navigation'} id="main-navigation">
      {[['#work', 'Work'], ['#about', 'About'], ['#learning', 'Learning'], ['#offscreen', 'Off screen'], ['#contact', 'Say hi']].map(([href, label], index) => <a key={href} href={href} onClick={() => setOpen(false)}><span className="nav-index">0{index + 1}</span>{label}{href === '#contact' && <Arrow diagonal/>}</a>)}
    </nav>
    <div className="header-controls"><button className="motion-toggle" onClick={toggleMotion} aria-pressed={paused} title={paused ? 'Resume animations' : 'Pause animations'} aria-label={paused ? 'Resume animations' : 'Pause animations'}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{paused ? <path d="m5 3 8 5-8 5V3Z"/> : <path d="M5 3v10M11 3v10"/>}</svg></button><button className="menu-toggle" aria-controls="main-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}<span aria-hidden="true">{open ? '−' : '+'}</span></button></div>
  </header>;
}

export function CopyDiscord({username}: {username: string}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {if (state !== 'copied') return; const timer = setTimeout(() => setState('idle'), 3000); return () => clearTimeout(timer);}, [state]);
  async function copy() {
    try {await navigator.clipboard.writeText(username); setState('copied');}
    catch {setState('failed');}
  }
  return <div className="discord-contact"><button className="social-row" onClick={copy}><span className="social-name">Discord</span><span className="social-handle">{username}</span><span className="copy-label">{state === 'copied' ? 'Copied ✓' : 'Copy ↗'}</span></button><span className="sr-only" role="status">{state === 'copied' ? 'Discord username copied to clipboard.' : ''}</span>{state === 'failed' && <p className="copy-fallback" role="status">Select and copy: <code>{username}</code></p>}</div>;
}
