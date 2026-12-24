import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchAllPublicRepositories, normalizeRepository, safeWebUrl, filterRepositories, type Repository} from '../lib/github-core';
const raw = (id: number, extra = {}) => ({id, name: `repo-${id}`, private: false, owner: {login: 'scomyrm-cmd'}, html_url: `https://github.com/scomyrm-cmd/repo-${id}`, updated_at: '2026-12-01T00:00:00Z', ...extra});

test('all API pages are collected, deduplicated, and limited to public owner repositories', async () => {
  const calls: string[] = [];
  const repos = await fetchAllPublicRepositories('scomyrm-cmd', async url => {
    calls.push(url);
    if (calls.length === 1) return Response.json([raw(1), raw(2, {private: true}), raw(3, {owner: {login: 'someone-else'}})], {headers: {link: '<https://api.github.com/users/scomyrm-cmd/repos?page=2>; rel="next"'}});
    return Response.json([raw(1), raw(4, {fork: true, archived: true, language: 'Python'})]);
  });
  assert.equal(calls.length, 2);
  assert.deepEqual(repos.map(r => r.id), [1, 4]);
  assert.equal(repos[1].fork, true);
  assert.equal(repos[1].archived, true);
});

test('GitHub pagination cannot send a server token to another origin', async () => {
  let calls = 0;
  await assert.rejects(() => fetchAllPublicRepositories('scomyrm-cmd', async () => {
    calls++;
    return Response.json([raw(1)], {headers: {link: '<https://example.com/steal>; rel="next"'}});
  }, 'test-server-secret'), /Unexpected GitHub/);
  assert.equal(calls, 1);
});

test('rate limits, malformed responses, and looping pages fail safely', async () => {
  await assert.rejects(() => fetchAllPublicRepositories('scomyrm-cmd', async () => new Response('', {status: 403})), /403/);
  await assert.rejects(() => fetchAllPublicRepositories('scomyrm-cmd', async () => Response.json({error: 'invalid'})), /Unexpected/);
  await assert.rejects(() => fetchAllPublicRepositories('scomyrm-cmd', async url => Response.json([], {headers: {link: `<${url}>; rel="next"`}})), /loop/);
});

test('unsafe demo URLs are rejected and missing metadata stays honest', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', 'ftp://example.com', 'https://user:pass@example.com', 'http://localhost:3000', 'https://127.0.0.1', 'https://192.168.1.1', 'no-url']) assert.equal(safeWebUrl(value), null);
  assert.equal(safeWebUrl('https://example.com/demo'), 'https://example.com/demo');
  const repo = normalizeRepository(raw(1, {homepage: 'javascript:alert(1)'}), 'scomyrm-cmd');
  assert.equal(repo?.demo, null);
  assert.equal(repo?.description, null);
  assert.equal(repo?.language, null);
});

test('search, language filter, and sorting apply to the complete collection', () => {
  const repos = [normalizeRepository(raw(1, {name: 'zeta', language: 'Python', description: 'An experiment'}), 'scomyrm-cmd'), normalizeRepository(raw(2, {name: 'alpha', language: 'TypeScript', updated_at: '2026-12-24T00:00:00Z'}), 'scomyrm-cmd')].filter(Boolean) as Repository[];
  assert.deepEqual(filterRepositories(repos, '', 'all', 'updated').map(r => r.name), ['alpha', 'zeta']);
  assert.deepEqual(filterRepositories(repos, 'experiment', 'Python', 'name').map(r => r.name), ['zeta']);
  assert.equal(filterRepositories(repos, 'missing', 'all', 'updated').length, 0);
});
