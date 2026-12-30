'use client';
import { useEffect, useState } from 'react';
import type { PublicCredential } from '@/lib/credentials-core';
import { Arrow } from './icons';

export function CredentialsSection() {
  const [items, setItems] = useState<PublicCredential[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  async function load(signal?: AbortSignal) {
    setState('loading');
    try {
      const response = await fetch('/api/credentials', { cache: 'no-store', signal });
      if (!response.ok) throw new Error('Unavailable');
      const data = await response.json();
      setItems(data.items);
      setState('ready');
    } catch {
      if (!signal?.aborted) setState('error');
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);
  return (
    <section
      className="credentials-section section-shell section-space"
      id="learning"
      aria-labelledby="learning-title"
    >
      <div className="section-title reveal">
        <div>
          <span className="mono eyebrow">03 / Learning</span>
          <h2 id="learning-title">
            Skills &amp; <em>certificates.</em>
          </h2>
        </div>
      </div>
      <div aria-busy={state === 'loading'}>
        {state === 'loading' && (
          <p className="shelf-message" role="status">
            Opening the learning shelf…
          </p>
        )}
        {state === 'error' && (
          <div className="shelf-message" role="status">
            <p>The shelf couldn’t load just now.</p>
            <button className="text-link" onClick={() => load()}>
              Try again ↗
            </button>
          </div>
        )}
        {state === 'ready' && items.length === 0 && (
          <p className="shelf-message">I’ll post my first certificates here as I earn them.</p>
        )}
        {state === 'ready' && items.length > 0 && (
          <div className="credential-list">
            {items.map((item, index) => (
              <article className="credential-row" key={item.id}>
                <div className="credential-cover" aria-hidden="true">
                  {item.hasFile && item.fileType === 'image/webp' ? (
                    <img
                      src={`/api/credentials/${item.id}/file`}
                      alt=""
                      loading="lazy"
                      width={220}
                      height={160}
                    />
                  ) : (
                    <>
                      <span className="mono">
                        {item.kind === 'skill' ? 'IN THE TOOLBOX' : 'ON THE RECORD'}
                      </span>
                      <b>
                        {item.issuer.slice(0, 1).toUpperCase()}
                        <i>.</i>
                      </b>
                      <span className="mono">{String(index + 1).padStart(2, '0')} / LEARNING</span>
                    </>
                  )}
                </div>
                <div className="credential-copy">
                  <div className="credential-meta mono">
                    <span>{item.issuer}</span>
                    <span>
                      {item.kind === 'skill' ? 'SKILL' : 'CERTIFICATE'}
                      {item.date && ` / ${item.date}`}
                    </span>
                  </div>
                  <h3>{item.title}</h3>
                  {item.description && <p>{item.description}</p>}
                  <div className="credential-links">
                    {item.url && (
                      <a className="text-link" href={item.url} target="_blank" rel="noopener noreferrer">
                        {item.kind === 'skill' ? 'Related link' : 'View credential'} <Arrow diagonal />
                      </a>
                    )}
                    {item.hasFile && (
                      <a
                        className="text-link"
                        href={`/api/credentials/${item.id}/file`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {item.fileType === 'application/pdf' ? 'Download certificate' : 'View certificate'}{' '}
                        <Arrow diagonal />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <noscript>
        <p>
          Visit{' '}
          <a className="text-link" href="/api/credentials">
            the public learning list
          </a>{' '}
          to see shared entries.
        </p>
      </noscript>
    </section>
  );
}
