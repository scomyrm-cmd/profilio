'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';

const scenes = [
  { id: 'atlas', title: 'Atlas nights', alt: 'A skater above a mountain valley under a crescent moon' },
  { id: 'rooftops', title: 'Afterglow', alt: 'The skater on a rooftop above a pink city sunset' },
  { id: 'atlantic', title: 'Northern lights', alt: 'A lighthouse and the skater beneath a green aurora' },
];

export function HeroScene({ children }: { children: ReactNode }) {
  const [scene, setScene] = useState(0);
  const [ready, setReady] = useState(0);
  const [loaded, setLoaded] = useState([0]);
  const sky = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.scene = scenes[ready].id;
    return () => {
      delete root.dataset.scene;
      cancelAnimationFrame(frame.current);
    };
  }, [ready]);

  useEffect(() => {
    if (scene === ready) return;
    const picture = new window.Image();
    let cancelled = false;
    picture.onload = () => {
      if (!cancelled) setReady(scene);
    };
    picture.onerror = () => {
      if (!cancelled) setScene(ready);
    };
    picture.src = '/' + scenes[scene].id + '.webp';
    return () => {
      cancelled = true;
    };
  }, [scene, ready]);

  function change(direction: number) {
    const next = (scene + direction + scenes.length) % scenes.length;
    if (!loaded.includes(next)) setLoaded([...loaded, next]);
    setScene(next);
  }

  function move(x: number, y: number) {
    if (
      document.documentElement.dataset.motion === 'paused' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (sky.current) sky.current.style.transform = 'translate3d(' + x * 14 + 'px,' + y * 12 + 'px,0)';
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
        <div className="panorama" ref={sky}>
          {scenes.map(
            ({ id, alt }, index) =>
              loaded.includes(index) && (
                <Image
                  key={id}
                  className={ready === index ? 'current' : ''}
                  aria-hidden={ready !== index}
                  src={'/' + id + '.webp'}
                  alt={alt}
                  unoptimized
                  fill
                  priority={index === 0}
                  loading={index ? 'eager' : undefined}
                />
              ),
          )}
        </div>
        <div className="starlight" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 61.7) % 100) + '%',
                top: ((i * 23.3) % 43) + '%',
                animationDelay: -i * 0.83 + 's',
              }}
            />
          ))}
        </div>
        <div className="meteor" aria-hidden="true" />
        <div className="meteor second" aria-hidden="true" />
      </div>
      <div className="section-shell hero-grid">{children}</div>
      <div className="hero-bottom section-shell">
        <a href="#work" className="scroll-cue mono">
          <ArrowDown size={17} />
          Scroll to explore
        </a>
        <div className="scenes" role="group" aria-label="Landscape scenes">
          <span className="scene-name mono" aria-live="polite" aria-atomic="true">
            <b>0{ready + 1}</b>
            <span key={ready}>{scenes[ready].title}</span>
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
