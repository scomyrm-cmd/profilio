'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  entryChallenges,
  entryHints,
  chooseEntryChallenge,
  matchesEntryPhrase,
} from '@/lib/entry-challenges';
import { Asterisk, Arrow, OrbitMark } from './icons';

const LAST_CHALLENGE = 'bouya.entry.last-challenge';

function RobotIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v3m-2-3h4M5 9a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9Zm-3 3v4m20-4v4M9 16h6" />
      <circle cx="9" cy="12" r=".8" fill="currentColor" />
      <circle cx="15" cy="12" r=".8" fill="currentColor" />
    </svg>
  );
}

export function EntryGate() {
  const dialog = useRef<HTMLDialogElement>(null);
  const robotButton = useRef<HTMLButtonElement>(null);
  const hintText = useRef<HTMLParagraphElement>(null);
  const successTitle = useRef<HTMLHeadingElement>(null);
  const approved = useRef(false);
  const mounted = useRef(false);
  const [dismissed, setDismissed] = useState(false);
  const [challenge, setChallenge] = useState(entryChallenges[0]);
  const [complete, setComplete] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [hint, setHint] = useState(-1);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [confidence, setConfidence] = useState(42);

  const finishEntry = useCallback(() => {
    if (approved.current) return;
    approved.current = true;
    dialog.current?.close();
    delete document.documentElement.dataset.entryGate;
    setDismissed(true);
    const main = document.getElementById('main');
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    let previous: string | null = null;
    try {
      previous = window.sessionStorage.getItem(LAST_CHALLENGE);
    } catch {
      /* Random selection still works without storage. */
    }
    const selected = chooseEntryChallenge(previous);
    setChallenge(selected);
    try {
      window.sessionStorage.setItem(LAST_CHALLENGE, selected.id);
    } catch {
      /* No persistent access check. */
    }
    const element = dialog.current;
    try {
      // Upgrade the server-rendered popup to a native modal with a blurred backdrop.
      if (element?.open) element.close();
      element?.showModal();
      document.documentElement.dataset.entryGate = 'open';
    } catch {
      // A browser without the dialog API can still use the visible native robot form.
      if (element) element.open = true;
    }
    return () => {
      mounted.current = false;
      delete document.documentElement.dataset.entryGate;
      if (element?.open) element.close();
    };
  }, []);

  useEffect(() => {
    if (!complete) return;
    successTitle.current?.focus({ preventScroll: true });
    const timer = setTimeout(finishEntry, 1600);
    return () => clearTimeout(timer);
  }, [complete, finishEntry]);

  useEffect(() => {
    if (hint >= 0) hintText.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }, [hint]);

  function containKeyboardFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const element = dialog.current;
    if (!element) return;
    const controls = [
      ...element.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), a[href], select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      ),
    ].filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && (document.activeElement === first || !element.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || !element.contains(document.activeElement))
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    finishEntry();
  }

  function answer() {
    setFeedback('');
    setComplete(true);
  }
  function submitPhrase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (matchesEntryPhrase(phrase)) {
      answer();
      return;
    }
    const next = attempts + 1;
    setAttempts(next);
    if (next >= 3) setHint(entryHints.length - 1);
    setFeedback('Not quite. Try a hint, or take the robot shortcut below.');
  }

  if (dismissed) return null;
  const index = entryChallenges.findIndex((item) => item.id === challenge.id) + 1;
  const description = complete ? challenge.answer : challenge.prompt;

  return (
    <dialog
      ref={dialog}
      open
      className={`entry-dialog entry-accent-${challenge.accent}`}
      aria-labelledby="entry-title"
      aria-describedby="entry-description"
      aria-modal="true"
      onKeyDown={containKeyboardFocus}
      onCancel={(event) => event.preventDefault()}
      onClose={() => {
        // Escape and backdrop clicks do not approve entry.
        if (mounted.current && !approved.current && dialog.current && !dialog.current.open) {
          try {
            dialog.current.showModal();
          } catch {
            dialog.current.open = true;
          }
        }
      }}
      data-testid="entry-gate"
      data-challenge={challenge.id}
      data-stage={complete ? 'punchline' : 'challenge'}
    >
      <div className="entry-shell">
        <div className="entry-intro">
          <span className="entry-brand">
            <OrbitMark /> bouya.xyz
          </span>
          <h1 id="entry-title" tabIndex={-1} autoFocus>
            Vibe <em>check.</em>
          </h1>
        </div>
        <div className="entry-card">
          <div className="entry-card-top mono">
            <span>
              <i />
              {complete ? 'VERDICT: YOU’RE TUFF' : challenge.label}
            </span>
            <span>
              {String(index).padStart(2, '0')} / {entryChallenges.length}
            </span>
          </div>
          {complete ? (
            <div className="entry-punchline" role="status">
              <span className="entry-success-mark" data-testid="entry-success-check" aria-hidden="true">
                <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="29" />
                  <path d="m19 32 9 9 18-20" />
                </svg>
              </span>
              <h2 ref={successTitle} tabIndex={-1}>
                you're tuff not a robot
              </h2>
              <p id="entry-description">{challenge.answer}</p>
              <p className="entry-success-next">You’re in. Opening the site…</p>
            </div>
          ) : (
            <div className="entry-challenge">
              <h2>{challenge.title}</h2>
              <p id="entry-description">{description}</p>
              {challenge.kind === 'captcha' && (
                <button type="button" className="entry-captcha" onClick={answer}>
                  <span className="entry-checkbox" aria-hidden="true" />
                  <span>I’m not a robot</span>
                  <span className="entry-captcha-stamp" aria-hidden="true">
                    <Asterisk />
                    <small>probably.</small>
                  </span>
                </button>
              )}
              {challenge.kind === 'code' && (
                <div className="entry-code" aria-hidden="true">
                  <span>const</span> vibe = <em>"immaculate"</em>
                  <i>_</i>
                </div>
              )}
              {challenge.kind === 'progress' && (
                <div
                  className="entry-progress"
                  role="progressbar"
                  aria-label="Completely fictional patience download"
                  aria-valuenow={99}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span />
                  <b className="mono">99%</b>
                </div>
              )}
              {challenge.kind === 'deck' && (
                <div className="entry-skate-art" aria-hidden="true">
                  <span className="entry-tiny-deck">b.</span>
                  <i />
                  <i />
                  <span className="mono">TRICK NAME: ???</span>
                </div>
              )}
              {challenge.choices && (
                <div className={`entry-choices${challenge.kind === 'code' ? ' entry-code-choices' : ''}`}>
                  {challenge.choices.map((choice, choiceIndex) => (
                    <button type="button" onClick={answer} key={choice}>
                      <span className="mono">{String(choiceIndex + 1).padStart(2, '0')}</span>
                      <span>{choice}</span>
                      <Arrow />
                    </button>
                  ))}
                </div>
              )}
              {challenge.kind === 'slider' && (
                <div className="entry-slider-challenge">
                  <label>
                    <span className="mono">
                      CURRENT ENERGY <b>{confidence}%</b>
                    </span>
                    <input
                      aria-label="Main-character energy"
                      type="range"
                      min="0"
                      max="100"
                      value={confidence}
                      onChange={(event) => setConfidence(Number(event.target.value))}
                      aria-valuetext={`${confidence} percent, all values are welcome`}
                    />
                  </label>
                  <button type="button" className="entry-submit" onClick={answer}>
                    That feels correct <Arrow />
                  </button>
                </div>
              )}
              {challenge.kind === 'phrase' && (
                <form className="entry-phrase-form" onSubmit={submitPhrase}>
                  <label className="sr-only" htmlFor="entry-phrase">
                    Your four-word answer
                  </label>
                  <input
                    id="entry-phrase"
                    value={phrase}
                    onChange={(event) => setPhrase(event.target.value)}
                    placeholder="Type your extremely unbiased fact…"
                    maxLength={100}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-describedby="entry-hint entry-feedback"
                  />
                  <div className="entry-phrase-actions">
                    <button
                      type="button"
                      className="entry-hint-button"
                      onClick={() => setHint((value) => Math.min(value + 1, entryHints.length - 1))}
                    >
                      {hint < 0 ? 'Need a hint?' : hint === 0 ? 'Another hint' : 'Show the answer'}
                    </button>
                    <button type="submit" className="entry-submit">
                      Check answer <Arrow />
                    </button>
                  </div>
                  <p ref={hintText} id="entry-hint" className="entry-hint" role="status">
                    {hint >= 0 ? entryHints[hint] : 'Hint department: open for business.'}
                  </p>
                  <p id="entry-feedback" className="entry-feedback" role="status">
                    {feedback}
                  </p>
                </form>
              )}
            </div>
          )}
          {!complete && (
            <div className="entry-robot-shortcut">
              <p>Skip the puzzle</p>
              <form method="dialog" onSubmit={enter}>
                <button ref={robotButton} type="submit" className="entry-robot-button">
                  <RobotIcon />
                  <span>I'm a robot</span>
                  <Arrow diagonal />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
