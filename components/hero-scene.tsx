'use client';
import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';
import {Asterisk} from './icons';
import type {PublicProfile} from '@/lib/profile-core';

export function HeroScene({profile}: {profile: PublicProfile}) {
  const firstName = profile.name.split(/\s+/)[0];
  const codeName = firstName.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'learner';
  const [flipping, setFlipping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {if (timer.current) clearTimeout(timer.current);}, []);
  function flip() {setFlipping(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setFlipping(false), 950);}
  return <div className="hero-scene">
    <div className="scene-grid" aria-hidden="true"/>
    <span className="scene-coordinate mono" aria-hidden="true">IDEAS IN MOTION ↘</span>
    <div className="code-window" aria-hidden="true">
      <div className="window-bar"><div className="window-dots"><i/><i/><i/></div><span>{firstName.toLowerCase()} / currently.figuring.it.out</span><span>↗</span></div>
      <div className="code-body"><span className="code-comment">// no final version of me yet.</span><div><span className="code-pink">const</span> {codeName} = {'{'}</div><div className="code-indent">basedIn: <span className="code-lime">"{profile.country}"</span>,</div><div className="code-indent">curiosity: <span className="code-lime">Infinity</span>,</div><div className="code-indent">status: <span className="code-lime">"building"</span></div><div>{'}'};</div><div className="code-last">keepExploring()<span className="code-cursor">_</span></div></div>
      <div className="window-status"><span><i/> a work in progress</span><span>UTF-8</span></div>
    </div>
    <div className={`skateboard ${flipping ? 'is-flipping' : ''}`} aria-hidden="true"><div className="deck"><span className="deck-bolts top"/><div className="deck-orbits"><i/><i/><i/></div><b>KEEP<br/>GOING.</b><Asterisk className="deck-star"/><span className="deck-sign">bouya / 01</span><span className="deck-bolts bottom"/></div><span className="skate-wheel wheel-one"/><span className="skate-wheel wheel-two"/></div>
    <div className="profile-sticker"><span className="sticker-tape" aria-hidden="true"/><Image src={profile.imageSrc} alt={`${profile.name}’s chosen profile picture`} width={160} height={160} priority sizes="(max-width: 600px) 115px, 160px"/><span className="mono">the internet version of me ↗</span></div>
    <div className="curiosity-sticker" aria-hidden="true">STAY<br/>CURIOUS<Asterisk/></div>
    <svg className="scene-doodle" viewBox="0 0 150 90" fill="none" aria-hidden="true"><path d="M10 12c65-32 125 40 94 49-20 5-25-38 29-20m-13-9 17 9-10 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
    <button className="kickflip" onClick={flip} aria-label="Animate the skateboard kickflip">↻ <span>do a little kickflip</span></button>
    <span className="sr-only" role="status">{flipping ? 'Kickflip!' : ''}</span>
  </div>;
}
