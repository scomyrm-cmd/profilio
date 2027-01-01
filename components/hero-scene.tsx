'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';

const scenes = [
  { id: 'skate', title: 'Skate session', alt: 'A skateboarder in a hoodie caught mid-trick in black and white' },
  { id: 'medina', title: 'Marrakesh', alt: 'A busy street in the Marrakesh medina' },
  { id: 'vinyl', title: 'Side A', alt: 'A vinyl record with a bright orange label on a turntable' },
];

function Signature() {
  return (
    <svg className="signature" viewBox="0 0 340 148" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M91 18C105 -5 2 42 34 54C43 58 91 59 66 78C41 97 -1 100 15 87L32 78
        M138 30C155 -5 59 68 87 83Q97 90 133 62
        M166 25C148 26 112 95 150 79C183 64 199 7 155 38
        M178 80L210 20L203 72L249 20L228 81
        M265 24L270 58L322 12L238 108"/>
      <path d="M24 128Q108 97 310 88Q156 105 102 133" strokeWidth="5" />
    </svg>
  );
}

export function HeroScene({ children }: { children: ReactNode }) {
  const [scene, setScene] = useState(0);
  const stack = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.scene = scenes[scene].id;
    return () => {
      delete root.dataset.scene;
      cancelAnimationFrame(frame.current);
    };
  }, [scene]);

  function change(direction: number) {
    setScene((index) => (index + direction + scenes.length) % scenes.length);
  }

  function move(x: number, y: number) {
    if (
      document.documentElement.dataset.motion === 'paused' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (stack.current) stack.current.style.transform = 'translate3d(' + x * 14 + 'px,' + y * 12 + 'px,0)';
    });
  }

  return (
    <section
      className="hero"
      id="top"
      aria-labelledby="hero-title"
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse')
          move(0.5 - event.clientX / innerWidth, 0.5 - event.clientY / innerHeight);
      }}
      onPointerLeave={() => move(0, 0)}
      onTouchStart={(event) => {
        const point = event.touches[0];
        swipe.current =
          event.touches.length === 1 && !(event.target as Element).closest('a,button')
            ? { x: point.clientX, y: point.clientY }
            : null;
      }}
      onTouchEnd={(event) => {
        if (!swipe.current) return;
        const point = event.changedTouches[0];
        const dx = point.clientX - swipe.current.x;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(point.clientY - swipe.current.y))
          change(dx < 0 ? 1 : -1);
        swipe.current = null;
      }}
    >
      <div className="hero-scene">
        <div className="panorama" ref={stack}>
          <div className="photo-stack">
            {scenes.map(({ id, alt }, index) => (
              <div key={id} className="print" data-position={(index - scene + scenes.length) % scenes.length}>
                <Image
                  className={scene === index ? 'current' : ''}
                  aria-hidden={scene !== index}
                  src={'/' + id + '.webp'}
                  alt={alt}
                  unoptimized
                  fill
                  priority={index === 0}
                  loading={index ? 'eager' : undefined}
                />
              </div>
            ))}
            <div className="tape" aria-hidden="true" />
            <svg className="scribble" viewBox="0 0 110 114" aria-hidden="true" fill="none"
              stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
              <path d="M32 102L62 6L72 99L9 35L105 47L23 91M15 38L94 44M55 19L35 96"/>
            </svg>
            <div className="code-stamp" aria-hidden="true">&lt;/&gt;</div>
            <Signature />
          </div>
        </div>
      </div>
      <div className="section-shell hero-grid">{children}</div>
      <div className="hero-bottom section-shell">
        <a href="#work" className="scroll-cue mono">
          <ArrowDown size={17} />
          Scroll to explore
        </a>
        <div className="scenes" role="group" aria-label="Photo scenes">
          <span className="scene-name mono" aria-live="polite" aria-atomic="true">
            <b>0{scene + 1}</b>
            <span key={scene}>{scenes[scene].title}</span>
          </span>
          <button aria-label="Previous scene" onClick={() => change(-1)}>
            <ArrowLeft size={18} />
          </button>
          <button aria-label="Next scene" onClick={() => change(1)}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function Skateboard() {
  const [flipping, setFlipping] = useState(false);
  return (
    <button
      className="kickflip"
      onClick={() => setFlipping(true)}
      onAnimationEnd={() => setFlipping(false)}
      aria-label="Animate the skateboard kickflip"
    >
      <span className={flipping ? 'board flipping' : 'board'} aria-hidden="true">
        <i />
        bouya.
        <i />
      </span>
      Kickflip ↻
    </button>
  );
}
