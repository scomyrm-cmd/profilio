export type Repository = {
  id: number; name: string; description: string | null; language: string | null;
  url: string; demo: string | null; fork: boolean; archived: boolean; updatedAt: string;
};
export type ProjectCollection = {
  repositories: Repository[]; status: 'live' | 'snapshot' | 'unavailable'; fetchedAt: string;
};
type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export function safeWebUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    if (!url.hostname.includes('.') || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) return null;
    if (url.hostname.endsWith('.local') || url.hostname.endsWith('.internal')) return null;
    return url.href;
  } catch { return null; }
}

export function normalizeRepository(raw: Record<string, unknown>, username: string): Repository | null {
  const owner = raw.owner as {login?: string} | undefined;
  if (raw.private !== false || owner?.login?.toLowerCase() !== username.toLowerCase()) return null;
  if (typeof raw.name !== 'string' || typeof raw.id !== 'number') return null;
  const url = safeWebUrl(raw.html_url);
  if (!url || new URL(url).hostname !== 'github.com') return null;
  return {
    id: raw.id, name: raw.name, description: typeof raw.description === 'string' ? raw.description : null,
    language: typeof raw.language === 'string' ? raw.language : null,
    url, demo: safeWebUrl(raw.homepage), fork: raw.fork === true, archived: raw.archived === true,
    updatedAt: typeof raw.updated_at === 'string' && Number.isFinite(Date.parse(raw.updated_at)) ? raw.updated_at : new Date(0).toISOString(),
  };
}

// Follow the API's pagination links. Never trust a link to a different host/path.
export async function fetchAllPublicRepositories(username: string, fetcher: Fetcher = fetch, token?: string): Promise<Repository[]> {
  const origin = 'https://api.github.com';
  const path = `/users/${encodeURIComponent(username)}/repos`;
  let next: string | null = `${origin}${path}?type=owner&per_page=100&sort=updated&direction=desc`;
  const seen = new Set<string>();
  const repositories = new Map<number, Repository>();
  while (next) {
    if (seen.has(next)) throw new Error('GitHub pagination loop');
    const url = new URL(next);
    if (url.origin !== origin || url.pathname !== path) throw new Error('Unexpected GitHub pagination URL');
    seen.add(next);
    const response = await fetcher(next, {
      headers: {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? {Authorization: `Bearer ${token}`} : {})},
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    const page: unknown = await response.json();
    if (!Array.isArray(page)) throw new Error('Unexpected GitHub response');
    for (const raw of page) {
      if (!raw || typeof raw !== 'object') continue;
      const repo = normalizeRepository(raw as Record<string, unknown>, username);
      if (repo) repositories.set(repo.id, repo);
    }
    const link = response.headers.get('link');
    next = link?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
  }
  return [...repositories.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function filterRepositories(repositories: Repository[], query: string, language: string, sort: string): Repository[] {
  const needle = query.trim().toLocaleLowerCase();
  return repositories.filter(repo => (!needle || `${repo.name} ${repo.description ?? ''} ${repo.language ?? ''}`.toLocaleLowerCase().includes(needle))
    && (language === 'all' || (repo.language ?? 'Other') === language))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
