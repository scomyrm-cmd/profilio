'use client';
import { useMemo, useState } from 'react';
import { filterRepositories, type ProjectCollection } from '@/lib/github-core';
import { Arrow } from './icons';
const PAGE_SIZE = 4;
const colors: Record<string, string> = {
  TypeScript: '#3268d5',
  JavaScript: '#8d6800',
  Python: '#3b7a50',
  HTML: '#c54f32',
  CSS: '#8755be',
  Java: '#b96c37',
};

export function ProjectExplorer({ initial, github }: { initial: ProjectCollection; github: string }) {
  const [collection, setCollection] = useState(initial);
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('all');
  const [sort, setSort] = useState('updated');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const languages = useMemo(
    () => [...new Set(collection.repositories.map((r) => r.language ?? 'Other'))].sort(),
    [collection],
  );
  const filtered = useMemo(
    () => filterRepositories(collection.repositories, query, language, sort),
    [collection, query, language, sort],
  );
  function reset() {
    setQuery('');
    setLanguage('all');
    setSort('updated');
    setVisible(PAGE_SIZE);
  }
  async function retry() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/projects', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      const data: ProjectCollection = await response.json();
      setCollection(data);
      if (data.status !== 'live')
        setError('GitHub is still unavailable. The last saved public projects are shown below.');
    } catch {
      setError('Couldn’t reach GitHub just now. You can still explore my profile directly.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="project-explorer" id="repositories">
      <div className="index-heading">
        <div>
          <h3>
            Repository index
            <span className="index-count">{String(collection.repositories.length).padStart(2, '0')}</span>
          </h3>
        </div>
        <a
          href={github + '?tab=repositories'}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          GitHub <Arrow diagonal />
        </a>
      </div>
      <div className="project-toolbar">
        <label className="search-field">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="6" />
            <path d="m15 15 5 5" />
          </svg>
          <span className="sr-only">Search projects</span>
          <input
            type="search"
            placeholder="Find something I’ve built…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
          />
        </label>
        <label className="select-field">
          <span className="sr-only">Filter by language</span>
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setVisible(PAGE_SIZE);
            }}
          >
            <option value="all">All languages</option>
            {languages.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="select-field sort-field">
          <span className="sr-only">Sort projects</span>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setVisible(PAGE_SIZE);
            }}
          >
            <option value="updated">Recently updated</option>
            <option value="name">Name: A–Z</option>
          </select>
        </label>
      </div>
      {collection.status !== 'live' && (
        <div className="api-notice" role="status">
          <p>
            {collection.status === 'snapshot'
              ? `GitHub is taking a break. Showing a public snapshot from ${new Date(collection.fetchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}.`
              : 'Projects couldn’t be loaded right now.'}
          </p>
          <button onClick={retry} disabled={loading}>
            {loading ? 'Refreshing…' : 'Try again ↻'}
          </button>
        </div>
      )}
      {error && (
        <p className="api-error" role="status">
          {error}
        </p>
      )}
      <div className="repository-list" aria-busy={loading}>
        {filtered.slice(0, visible).map((repo, i) => (
          <article key={repo.id} className="repository-row">
            <span className="repo-number mono" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="repo-details">
              <h4>
                <a href={repo.url} target="_blank" rel="noopener noreferrer">
                  {repo.name}
                </a>
                {repo.fork && <span className="repo-badge">Fork</span>}
                {repo.archived && <span className="repo-badge">Archived</span>}
              </h4>
              {repo.description && <p>{repo.description}</p>}
              <time dateTime={repo.updatedAt} className="mono">
                Updated{' '}
                {new Date(repo.updatedAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </time>
            </div>
            <span className="repo-language mono">
              <i style={{ background: colors[repo.language ?? ''] ?? '#686b61' }} />
              {repo.language ?? 'Other'}
            </span>
            <div className="repo-actions">
              <a
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View code for ${repo.name}`}
              >
                View code <Arrow diagonal />
              </a>
              {repo.demo && (
                <a
                  href={repo.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Live demo of ${repo.name}`}
                >
                  Live demo <Arrow diagonal />
                </a>
              )}
            </div>
          </article>
        ))}
        {!filtered.length && (
          <div className="empty-projects">
            <span aria-hidden="true">(ø)</span>
            <h4>{collection.repositories.length ? 'Nothing in this corner.' : 'The workbench is quiet.'}</h4>
            <p>
              {collection.repositories.length
                ? 'Try a different search or language.'
                : 'Visit my GitHub to see what I’m working on.'}
            </p>
            {collection.repositories.length ? (
              <button className="button button-small" onClick={reset}>
                Clear filters
              </button>
            ) : (
              <a className="button button-small" href={github}>
                Open GitHub <Arrow diagonal />
              </a>
            )}
          </div>
        )}
      </div>
      <div className="index-bottom">
        <p className="mono" role="status" aria-live="polite">
          Showing {Math.min(visible, filtered.length)} of {filtered.length}{' '}
          {filtered.length === 1 ? 'repository' : 'repositories'}
        </p>
        {filtered.length > visible && (
          <button className="load-more" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
            A little more <span aria-hidden="true">+</span>
          </button>
        )}
        <span className="mono api-label">
          <i />
          {collection.status === 'live' ? 'FROM THE GITHUB API' : 'SAVED PUBLIC PROJECTS'}
        </span>
      </div>
    </div>
  );
}
