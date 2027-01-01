'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Footprints,
  Timer,
  Orbit,
  Settings2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  Pause,
  Play,
  Camera,
  Map as MapIcon,
  Flag,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Navigation,
  Sparkles,
  Check,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  Car,
  RotateCcw,
  Zap,
  Gem,
  X,
  Trophy,
  MapPin,
  Gauge,
  ArrowUpFromLine,
  CircleHelp,
  Waves,
} from 'lucide-react';
import { Drive, idle, initialSave, parseSave, saveKey, time, type Controls } from './drive';
import { finds, setups, spots, paints, courses, dist, district } from './world';
import { drawMap, streetMap } from './map';
import { Motor } from './audio';

type Screen = 'intro' | 'drive' | 'pause' | 'garage' | 'map' | 'trials' | 'finish' | 'help';
const keys: Record<string, keyof Controls> = {
  KeyW: 'gas',
  ArrowUp: 'gas',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'drift',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
};
type View = ReturnType<typeof import('./view').createView>;
const colors = ['Lagoon', 'Cherry', 'Ice', 'Mango', 'Iris', 'Mint'];
const tabNames = {
  garage: 'Garage',
  map: 'Map & finds',
  trials: 'Time trials',
  help: 'Controls',
  pause: 'Paused',
  finish: 'Finish',
};

function Dial({
  children,
  title,
  click,
  extra = '',
}: {
  children: ReactNode;
  title: string;
  click: () => void;
  extra?: string;
}) {
  return (
    <button className={'bb-dial ' + extra} title={title} aria-label={title} onClick={click}>
      {children}
    </button>
  );
}

export default function Bay() {
  const canvas = useRef<HTMLCanvasElement>(null),
    flat = useRef<HTMLCanvasElement>(null),
    radar = useRef<HTMLCanvasElement>(null),
    atlas = useRef<HTMLCanvasElement>(null);
  const [g] = useState(() => new Drive(initialSave()));
  const [motor] = useState(() => new Motor());
  const buttons = useRef<Controls>(idle()),
    pointers = useRef(new Map<number, keyof Controls>());
  const [screen, setScreen] = useState<Screen>('intro'),
    mode = useRef<Screen>('intro');
  const [high, setHigh] = useState(false),
    raised = useRef(false);
  const [loaded, setLoaded] = useState(false),
    [lite, setLite] = useState(false),
    [local, setLocal] = useState(true);
  const [hint, setHint] = useState(0),
    [touch, setTouch] = useState(false);
  const [, update] = useState(0);
  const [overhead, setOverhead] = useState(false);
  const flatMode = useRef(false),
    auto = useRef(true);
  const look = useRef<{ id: number; x: number } | null>(null);
  const back = useRef<Screen>('intro');

  const panel = useRef<HTMLDivElement>(null);
  const refresh = () => update((n) => n + 1);
  function release() {
    buttons.current = idle();
    pointers.current.clear();
    look.current = null;
    g.orbit = 0;
  }
  function go(s: Screen) {
    release();
    mode.current = s;
    setScreen(s);
    if (s !== 'drive') motor.run(0, false, false);
    if (s === 'map') setHint(g.target ?? finds.findIndex((_, i) => !g.save.found.includes(i)));
  }
  function drive() {
    motor.wake(g.save.sound);
    go('drive');
  }
  function travel(i: number) {
    g.travelTo(i);
    drive();
  }
  function jam() {
    g.startSession();
    drive();
  }
  function changeView() {
    auto.current = false;
    flatMode.current = !flatMode.current;
    setOverhead(flatMode.current);
  }
  function cameraMode() {
    raised.current = !raised.current;
    setHigh(raised.current);
  }
  function toggleSound() {
    g.save.sound = !g.save.sound;
    motor.wake(g.save.sound);
    if (g.save.sound) motor.effect('gate');
    g.persist();
  }
  function toggleSky() {
    g.save.night = !g.save.night;
    g.persist();
  }
  function open(s: 'trials' | 'map' | 'garage' | 'help') {
    back.current = mode.current === 'intro' ? 'intro' : mode.current === 'drive' ? 'drive' : 'pause';
    go(s);
  }
  function closePanel() {
    if (mode.current === 'pause') drive();
    else if (mode.current === 'finish') {
      g.finish = null;
      drive();
    } else if (back.current === 'drive') drive();
    else go(back.current);
  }
  function race(i: number) {
    g.startRace(i);
    drive();
  }
  function recover() {
    g.rescue();
    drive();
  }
  useEffect(() => {
    let stopped = false,
      frame = 0,
      last = performance.now(),
      carry = 0,
      hud = 0,
      view: View | undefined;
    const map = streetMap();
    let sluggish = 0;
    try {
      g.save = parseSave(localStorage.getItem(saveKey));
    } catch {
      setLocal(false);
    }
    g.target = g.save.found.includes(0) ? null : 0;
    g.persist = () => {
      try {
        localStorage.setItem(saveKey, JSON.stringify(g.save));
      } catch {
        setLocal(false);
      }
      refresh();
    };
    g.sound = (s) => motor.effect(s);
    const surface = canvas.current!;
    const mobile = matchMedia('(pointer:coarse)');
    const onTouch = () => setTouch(true);
    setTouch(mobile.matches || navigator.maxTouchPoints > 0);
    function blur() {
      release();
      if (mode.current === 'drive') go('pause');
    }
    function visibility() {
      if (document.hidden) blur();
      last = performance.now();
    }
    function keydown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const active = mode.current === 'drive';
      if (e.code === 'Escape' || (e.code === 'KeyP' && (active || mode.current === 'pause'))) {
        e.preventDefault();
        if (e.repeat || mode.current === 'intro') return;
        if (active) go('pause');
        else closePanel();
        return;
      }
      if (!active) {
        if (e.repeat) return;
        if ((e.code === 'KeyM' && mode.current === 'map') || (e.code === 'KeyG' && mode.current === 'garage'))
          closePanel();
        return;
      }
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
        return;
      const control = keys[e.code];
      if (control) {
        e.preventDefault();
        if (control === 'drift' && !e.repeat) g.queueJump();
        buttons.current[control] = true;
        return;
      }
      if (e.repeat) return;
      switch (e.code) {
        case 'KeyE':
          g.interact();
          break;
        case 'KeyB':
          g.board();
          break;
        case 'KeyJ':
          if (!g.race) g.startSession();
          break;
        case 'KeyV':
          changeView();
          break;
        case 'KeyM':
          open('map');
          break;
        case 'KeyC':
          cameraMode();
          break;
        case 'KeyG':
          open('garage');
          break;
        case 'KeyR':
          g.rescue();
          break;
        case 'KeyN':
          toggleSky();
          break;
        case 'KeyH':
          if (g.driving) motor.effect('horn');
          break;
      }
    }
    function keyup(e: KeyboardEvent) {
      if (keys[e.code]) buttons.current[keys[e.code]] = false;
    }
    function fallback() {
      view?.dispose();
      view = undefined;
      setLite(true);
      setLoaded(true);
    }
    const lost = (e: Event) => {
      e.preventDefault();
      blur();
      fallback();
    };
    function loop(now: number) {
      if (stopped) return;
      frame = requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const s = mode.current,
        playing = s === 'drive';
      if (playing) {
        carry += dt;
        while (carry >= 1 / 120) {
          g.step(1 / 120, buttons.current);
          carry -= 1 / 120;
          if (g.finish) {
            go('finish');
            carry = 0;
            break;
          }
        }
      } else carry = 0;
      hud += dt;
      const tick = hud >= 0.07;
      if (tick) {
        hud = 0;
        if (playing) refresh();
        motor.run(
          g.speed,
          g.boosting,
          playing && g.driving,
          g.sliding ? Math.abs(g.slip) : 0,
          playing && g.onBoard && !g.jumpStart,
        );
        if (radar.current) drawMap(radar.current, map, g, 'radar');
        if (atlas.current) drawMap(atlas.current, map, g, 'atlas');
      }
      if (!playing && !tick && s !== 'intro' && s !== 'garage') return;
      if (view && !flatMode.current) {
        // A browser without GPU acceleration can expose WebGL but take seconds per frame.
        // Keep controls responsive on those devices; the driver can opt back into 3D.
        if (playing && auto.current && g.speed > 0) {
          sluggish = dt > 0.087 ? sluggish + 1 : 0;
          if (sluggish >= (view.software ? 2 : 15)) {
            auto.current = false;
            flatMode.current = true;
            setOverhead(true);
            g.say('Overhead mode', 'For smoother driving. Switch back to 3D from Pause.', 3);
            return;
          }
        }
        try {
          view.render(
            dt,
            s === 'intro' || (s === 'garage' && back.current === 'intro'),
            raised.current,
            playing,
          );
        } catch {
          fallback();
        }
      } else if (flat.current) {
        const el = flat.current;
        if (el.width !== el.clientWidth || el.height !== el.clientHeight) {
          el.width = el.clientWidth;
          el.height = el.clientHeight;
        }
        drawMap(el, map, g, 'flat');
      }
    }
    async function boot() {
      try {
        if (
          !surface.getContext('webgl2', {
            antialias: devicePixelRatio <= 1.5,
            powerPreference: 'high-performance',
          })
        )
          throw new Error('No 3D context');
        const { createView } = await import('./view');
        if (stopped) return;
        view = createView(surface, g);
        view.render(0, true, false, false);
        setLoaded(true);
      } catch {
        if (!stopped) fallback();
      }
      if (!stopped) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    }
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    window.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('visibilitychange', visibility);
    surface.addEventListener('webglcontextlost', lost);
    void boot();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      motor.close();
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
      window.removeEventListener('touchstart', onTouch);
      document.removeEventListener('visibilitychange', visibility);
      surface.removeEventListener('webglcontextlost', lost);
      view?.dispose();
    };
  }, [g, motor]);
  useEffect(() => {
    if (screen === 'drive') document.getElementById('main')?.focus({ preventScroll: true });
    if (panel.current) {
      panel.current.scrollTop = 0;
      panel.current.focus({ preventScroll: true });
    }
  }, [screen]);
  function pad(key: keyof Controls, label: string, icon: ReactNode) {
    function lift(id: number) {
      const action = pointers.current.get(id);
      if (action) {
        pointers.current.delete(id);
        buttons.current[action] = [...pointers.current.values()].includes(action);
      }
    }
    return (
      <button
        aria-label={label}
        className={'bb-pedal ' + key + (buttons.current[key] ? ' down' : '')}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, key);
          if (key === 'drift') g.queueJump();
          buttons.current[key] = true;
        }}
        onLostPointerCapture={(e) => lift(e.pointerId)}
        onPointerCancel={(e) => lift(e.pointerId)}
        onPointerUp={(e) => lift(e.pointerId)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {icon}
      </button>
    );
  }
  const { found, bests, night, sound } = g.save,
    goal = g.destination,
    running = screen === 'drive',
    intro = screen === 'intro';
  const selected = hint < 0 ? 0 : hint;
  const soundButton = (
    <Dial title={sound ? 'Mute game' : 'Enable sound'} click={toggleSound}>
      {sound ? <Volume2 /> : <VolumeX />}
    </Dial>
  );
  const sunButton = (
    <Dial title={night ? 'Switch to sunset' : 'Switch to night'} click={toggleSky}>
      {night ? <Sun /> : <Moon />}
    </Dial>
  );
  const home = (
    <a className="bb-home" href="/">
      <ArrowLeft /> bouya.xyz
    </a>
  );
  const total = (
    <>
      <Gem />
      {found.length} / {finds.length}
    </>
  );
  const openMenu = (
    <div className="bb-links">
      {intro ? (
        <>
          <button
            onClick={() => {
              g.interact();
              drive();
            }}
          >
            <Footprints />
            On foot
          </button>
          <button onClick={() => travel(0)}>
            <Orbit />
            Skate park
          </button>
        </>
      ) : (
        !g.race && (
          <>
            <button onClick={() => travel(0)}>
              <Orbit />
              Skate park
            </button>
            <button onClick={jam}>
              <Timer />
              Skate jam
            </button>
          </>
        )
      )}
      <button onClick={() => open('map')}>
        <MapIcon />
        Map & finds
      </button>
      <button onClick={() => open('garage')}>
        <Car />
        Garage
      </button>
      <button onClick={() => open('trials')}>
        <Flag />
        Time trials
      </button>
      <button onClick={() => open('help')}>
        <CircleHelp />
        Controls
      </button>
    </div>
  );
  return (
    <>
      <canvas ref={canvas} className="bb-scene" hidden={lite || overhead} aria-label="Bouya Bay, 3D view" />
      {(lite || overhead) && <canvas ref={flat} className="bb-scene" aria-label="Bouya Bay, overhead view" />}
      {!loaded ? (
        <div className="bb-load">
          <Waves /> Loading Bouya Bay…
        </div>
      ) : intro ? (
        <>
          <div className="bb-shade" />
          <div className="bb-top">
            {home}
            <div className="bb-row">
              {sunButton}
              {soundButton}
            </div>
          </div>
          <div className="bb-title">
            <div className="bb-kicker">
              <span />
              SCOMY ARCADE
            </div>
            <h1>
              Bouya
              <br />
              <b>Bay</b>
            </h1>
            <p>Cruise the coast, skate the park and find 16 pieces of my world.</p>
            <button className="bb-primary" onClick={drive}>
              <Play fill="currentColor" />
              Free drive
              <ArrowUpRight />
            </button>
            {openMenu}
            {lite && <small>Overhead mode · 3D unavailable</small>}
            {!local && <small>Storage unavailable. Progress lasts for this visit.</small>}
          </div>
        </>
      ) : running ? (
        <>
          <div
            className={'bb-drive' + (touch ? ' touch' : '')}
            onPointerDown={(e) => {
              if (overhead || e.target !== e.currentTarget) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              look.current = { id: e.pointerId, x: e.clientX };
            }}
            onPointerMove={(e) => {
              const prev = look.current;
              if (!prev || prev.id !== e.pointerId) return;
              g.orbit -= (e.clientX - prev.x) * 0.009;
              prev.x = e.clientX;
            }}
            onLostPointerCapture={(e) => {
              if (e.pointerId === look.current?.id) {
                look.current = null;
                g.orbit = 0;
              }
            }}
          >
            <div className="bb-top">
              <button className="bb-score" onClick={() => open('map')} aria-label="Open collection">
                <span>{total}</span>
                <strong>{district(g)}</strong>
              </button>
              <div className="bb-row">
                {soundButton}
                {!lite && !overhead && (
                  <Dial title={high ? 'Chase camera' : 'High camera'} click={cameraMode}>
                    <Camera />
                  </Dial>
                )}
                <Dial title="Pause game" click={() => go('pause')}>
                  <Pause fill="currentColor" />
                </Dial>
              </div>
            </div>
            {goal && (
              <div className="bb-goal">
                <Navigation
                  fill="currentColor"
                  style={{
                    transform:
                      'rotate(' + (Math.atan2(goal.x - g.x, g.z - goal.z) - g.heading - Math.PI / 4) + 'rad)',
                  }}
                />
                <div>
                  {g.race
                    ? 'Gate ' + (g.race.next + 1) + ' / ' + courses[g.race.course].points.length
                    : g.routeName}
                  <b>{Math.round(dist(g, goal))} m</b>
                </div>
                {g.race && <strong>{time(g.race.elapsed)}</strong>}
              </div>
            )}
            <div className="bb-messages" role="status">
              {g.toastTime > 0 ? (
                <div className="bb-toast" key={g.toast}>
                  <strong>{g.toast}</strong>
                  {g.detail && <span>{g.detail}</span>}
                </div>
              ) : g.speed < 0.45 && ((Math.abs(g.travel) < 0.1 && !g.race) || (g.race && !g.race.started)) ? (
                <span className="bb-tip">
                  {g.race ? 'Go through the gold gates. ' : ''}
                  {g.onBoard
                    ? touch
                      ? 'Hold ↑ to push · Ollie on the ramp'
                      : 'W to push · Space to ollie · Shift + Space to kickflip'
                    : !g.driving
                      ? touch
                        ? 'Hold ↑ to move · Tap Skate to ride'
                        : 'WASD to walk · Shift to run · Space to jump'
                      : touch
                        ? 'Hold ↑ to drive. Steer with ‹ and ›.'
                        : 'WASD or arrows to drive · M for map'}
                </span>
              ) : g.grind > 0 ? (
                <strong className="bb-tip">Grind · {Math.floor(g.grind)} m</strong>
              ) : g.onBoard && g.stunt ? (
                <strong className="bb-tip">
                  {g.stunt === 'Air' ? (touch ? 'Ollie to flip' : 'Space to flip') : g.stunt}
                </strong>
              ) : g.sliding ? (
                <strong className="bb-tip">
                  Drift · {Math.floor(g.slide)} m · {Math.round((Math.abs(g.slip) * 180) / Math.PI)}°
                </strong>
              ) : null}
            </div>
            <button className="bb-radar" aria-label="Open city map" onClick={() => open('map')}>
              <canvas width="320" height="320" ref={radar} />
              <MapIcon />
            </button>
            {!g.race && (
              <div className="bb-actions">
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    g.interact();
                    refresh();
                  }}
                >
                  {!touch && <kbd>E</kbd>}
                  {g.driving ? 'Exit car' : g.canEnter ? 'Enter car' : 'Find car'}
                </button>
                {!g.driving && (
                  <button
                    onClick={(e) => {
                      e.currentTarget.blur();
                      g.board();
                      refresh();
                    }}
                  >
                    {!touch && <kbd>B</kbd>}
                    {g.onBoard ? 'Walk' : 'Skate'}
                  </button>
                )}
              </div>
            )}
            <div className="bb-speed">
              <div>
                <em>{g.forward < -0.5 ? 'R' : ''}</em>
                <b>{Math.round(g.speed * 3.6)}</b> km/h
              </div>
              {g.onBoard ? (
                <div className="bb-points">
                  {g.skateTimer > 0 ? <span>{Math.ceil(g.skateTimer)}s · </span> : null}
                  {g.skateScore} pts {g.comboTime > 0 ? '×' + g.combo : ''}
                </div>
              ) : !g.driving ? (
                <span>On foot</span>
              ) : (
                <div className="bb-tank">
                  <Zap fill="currentColor" />
                  <span>
                    <i style={{ width: g.tank + '%' }} />
                  </span>
                </div>
              )}
            </div>
            {touch ? (
              <div className="bb-touch">
                <div>
                  {g.driving
                    ? pad('drift', 'Handbrake', 'Drift')
                    : g.onBoard
                      ? pad('drift', 'Ollie', 'Ollie')
                      : pad('drift', 'Jump', 'Jump')}
                  {pad('left', 'Steer left', <ChevronLeft />)}
                  {pad('right', 'Steer right', <ChevronRight />)}
                </div>
                <div>
                  {!g.driving
                    ? pad('boost', g.onBoard ? 'Push faster' : 'Sprint', g.onBoard ? 'Push +' : 'Sprint')
                    : pad(
                        'boost',
                        'Boost',
                        <>
                          <Zap /> Boost
                        </>,
                      )}
                  {pad('brake', g.driving ? 'Brake and reverse' : 'Back', <ArrowDown />)}
                  {pad('gas', g.driving ? 'Accelerate' : g.onBoard ? 'Push' : 'Move forward', <ArrowUp />)}
                </div>
              </div>
            ) : (
              <div className="bb-keys">
                <kbd>Space</kbd> {g.driving ? 'Drift' : g.onBoard ? 'Ollie' : 'Jump'} <kbd>Shift</kbd>{' '}
                {g.driving ? 'Boost' : g.onBoard ? 'Push +' : 'Run'}
                {g.driving && (
                  <>
                    {' '}
                    <kbd>B</kbd> Skate
                  </>
                )}
                {g.onBoard && (
                  <>
                    {' '}
                    <kbd>J</kbd> Jam
                  </>
                )}{' '}
                <kbd>M</kbd> Map <kbd>R</kbd> Recover <kbd>Esc</kbd> Menu
              </div>
            )}
          </div>
        </>
      ) : (
        <div className={'bb-overlay ' + screen}>
          <div className="bb-panel" role="dialog" aria-label={tabNames[screen]} ref={panel} tabIndex={-1}>
            <div className="bb-head">
              <h2>{tabNames[screen]}</h2>
              <Dial title={screen === 'pause' ? 'Resume game' : 'Close'} click={closePanel}>
                <X />
              </Dial>
            </div>
            {screen === 'pause' ? (
              <>
                <div className="bb-stats">
                  <span>{total} finds</span>
                  <span>
                    <ArrowUpFromLine /> {Math.round(g.save.jump)} m jump
                  </span>
                  <span>
                    <Gauge /> {Math.round(g.save.slide)} m drift
                  </span>
                </div>
                {g.race && (
                  <p>
                    {courses[g.race.course].name} · {time(g.race.elapsed)}
                  </p>
                )}
                <button className="bb-primary" onClick={drive}>
                  <Play /> Resume
                </button>
                {openMenu}
                <small>
                  Skate jam best · {g.save.jam} pts　 Free skate best · {g.save.tricks} pts　 Runway ·{' '}
                  {g.save.runway} km/h
                </small>
                <div className="bb-row">
                  <button className="bb-plain" onClick={recover}>
                    <RotateCcw />
                    {g.race
                      ? 'Restart trial'
                      : g.skateTimer
                        ? 'Restart jam'
                        : g.driving
                          ? 'Back to road'
                          : 'Return to car'}
                  </button>
                  {g.race && (
                    <button
                      className="bb-plain"
                      onClick={() => {
                        g.race = null;
                        drive();
                      }}
                    >
                      End trial
                    </button>
                  )}
                  {sunButton}
                  {soundButton}
                </div>
                {!lite && !overhead && (
                  <button
                    className="bb-plain"
                    aria-pressed={g.save.hq}
                    onClick={() => {
                      g.save.hq = !g.save.hq;
                      g.persist();
                    }}
                  >
                    <Settings2 />
                    Graphics · {g.save.hq ? 'High' : 'Performance'}
                  </button>
                )}
                {!lite && (
                  <button className="bb-plain" onClick={changeView}>
                    <Camera />
                    {overhead ? 'Switch to 3D' : 'Use overhead mode'}
                  </button>
                )}
                <div className="bb-row">
                  {home}
                  <small>{local ? 'Saved on this device' : 'Storage unavailable'}</small>
                </div>
              </>
            ) : screen === 'help' ? (
              <>
                <p>
                  Collect gold tokens in any mode. Use the map for clues and fast travel. Stop on flat ground
                  to leave the car. A pink dot marks where you parked.
                </p>
                <div className="bb-list">
                  {[
                    ['Move & steer', 'WASD / arrows'],
                    ['Exit, enter or locate car', 'E'],
                    ['Skate / walk', 'B'],
                    ['Sprint or push faster', 'Shift'],
                    ['Jump or ollie', 'Space'],
                    ['Kickflip', 'Shift + Space'],
                    ['Pop shove-it', 'Turn + Space'],
                    ['60-second skate jam', 'J'],
                    ['Brake, then reverse', 'S / ↓'],
                    ['Drift while turning', 'Space'],
                    ['Boost with throttle', 'Shift'],
                    ['City map / garage', 'M / G'],
                    ['Recover / restart trial', 'R'],
                    ['Look around in 3D', 'Drag the view'],
                    ['High camera / overhead', 'C / V'],
                    ['Night / horn', 'N / H'],
                    ['Pause', 'Esc / P'],
                  ].map(([action, key]) => (
                    <div key={action}>
                      {action}
                      <b>{key}</b>
                    </div>
                  ))}
                </div>
                <p>
                  On a phone, hold ↑ and steer with your other thumb. Hold Push + and tap Ollie to kickflip.
                  Ride along a rail to grind, then jump off. Chain tricks within 4.5 seconds for up to 8×
                  points. To drift, turn at speed, tap the handbrake and countersteer as the rear slides.
                </p>
              </>
            ) : screen === 'garage' ? (
              <>
                <p>
                  Coast GT · Pick a paint and handling setup. Collect gold tokens to unlock more tuning
                  options.
                </p>
                <div className="bb-cars">
                  {setups.map((car, i) => (
                    <button
                      key={car.name}
                      disabled={found.length < car.need}
                      aria-pressed={g.save.setup === i}
                      onClick={() => {
                        g.save.setup = i;
                        g.persist();
                      }}
                    >
                      {found.length < car.need ? <LockKeyhole /> : g.save.setup === i ? <Check /> : <Car />}
                      <span>
                        <b>{car.name}</b>
                        {found.length < car.need ? car.need + ' finds to unlock' : car.desc}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="bb-paints">
                  {paints.map((color, i) => (
                    <button
                      key={color}
                      aria-label={colors[i] + ' paint'}
                      aria-pressed={g.save.paint === i}
                      style={{ background: color }}
                      onClick={() => {
                        g.save.paint = i;
                        g.persist();
                      }}
                    >
                      {g.save.paint === i && <Check />}
                    </button>
                  ))}
                </div>
                <button className="bb-primary" onClick={drive}>
                  {g.driving ? 'Drive Coast GT' : 'Apply and return'}
                  <ArrowRight />
                </button>
              </>
            ) : screen === 'trials' ? (
              <>
                <p>
                  Choose a route to jump to its start. The timer begins when you hit the gas. Pass through
                  every gold gate in order.
                </p>
                <div className="bb-cars">
                  {courses.map((c, i) => (
                    <button key={c.name} onClick={() => race(i)}>
                      {bests[i] && bests[i] <= c.target ? <Trophy /> : <Flag />}
                      <span>
                        <b>{c.name}</b>
                        {c.points.length} gates · Gold {time(c.target)}
                        {bests[i] > 0 ? ' · Best ' + time(bests[i]) : ''}
                      </span>
                      <ArrowRight />
                    </button>
                  ))}
                </div>
              </>
            ) : screen === 'finish' && g.finish ? (
              <>
                <div className="bb-result">
                  <Trophy />
                  <b>{time(g.finish.elapsed)}</b>
                  <p>
                    {courses[g.finish.course].name}
                    {g.finish.record ? ' · Personal best' : ''}
                  </p>
                  <strong>
                    {g.finish.elapsed <= courses[g.finish.course].target
                      ? 'Gold earned!'
                      : 'Beat ' + time(courses[g.finish.course].target) + ' for gold'}
                  </strong>
                </div>
                <button className="bb-primary" onClick={() => race(g.finish!.course)}>
                  <RotateCcw />
                  Race again
                </button>
                <button className="bb-plain" onClick={closePanel}>
                  Keep exploring <ArrowRight />
                </button>
              </>
            ) : screen === 'map' ? (
              <>
                <div className="bb-map-grid">
                  <div>
                    <canvas className="bb-atlas" width="1150" height="560" ref={atlas} />
                    <div className="bb-legend">
                      <span>▲ You</span>
                      <span>● Found</span>
                      <span>■ Ramps</span>
                      <span>■ Boost</span>
                      {!g.driving && <span style={{ color: '#ff94d4' }}>● Car</span>}
                    </div>
                    {!g.race && (
                      <>
                        <b>Fast travel</b>
                        <div className="bb-links bb-travel">
                          {spots.map((p, i) => (
                            <button key={p.name} onClick={() => travel(i)}>
                              <MapPin />
                              {p.name}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    <p>
                      {g.race
                        ? 'The yellow line points toward your next gate. End the trial to hunt for tokens.'
                        : 'Choose a number for a clue. Fast travel brings your car along.'}
                    </p>
                  </div>
                  <div>
                    <div className="bb-stats">
                      <span>{total} finds</span>
                      {found.length === finds.length && (
                        <span>
                          <Sparkles /> Collection complete
                        </span>
                      )}
                    </div>
                    <div className="bb-grid">
                      {finds.map((f, i) => (
                        <button
                          key={f.name}
                          aria-pressed={selected === i}
                          aria-label={'Find ' + (i + 1) + (found.includes(i) ? ' collected' : '')}
                          onClick={() => setHint(i)}
                        >
                          {found.includes(i) ? <Check /> : String(i + 1).padStart(2, '0')}
                        </button>
                      ))}
                    </div>
                    <h3>{finds[selected].name}</h3>
                    <p>
                      {found.includes(selected)
                        ? finds[selected].interest + ' · ' + finds[selected].note
                        : finds[selected].clue}
                    </p>
                    {!found.includes(selected) && !g.race && (
                      <button
                        className="bb-primary"
                        onClick={() => {
                          g.carPin = false;
                          g.target = selected;
                          drive();
                        }}
                      >
                        <MapPin />
                        Track this find
                      </button>
                    )}
                    {(g.target !== null || g.carPin) && !g.race && (
                      <button
                        className="bb-plain"
                        onClick={() => {
                          g.target = null;
                          g.carPin = false;
                          refresh();
                        }}
                      >
                        Clear pin
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}
