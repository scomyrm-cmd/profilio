import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCredential, toPublicCredential, detectUpload, type Credential} from '../lib/credentials-core';
import {maySignIn, isOwnerId} from '../lib/owner';

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  Object.entries({kind: 'certificate', title: 'A completed course', issuer: 'IBM', date: '2026-12', description: '', url: 'https://example.com/credential', published: 'false', ...overrides}).forEach(([k,v]) => data.set(k,v));
  return data;
}
test('only the immutable owner GitHub account can sign in', () => {
  assert.equal(maySignIn('github', {id: 350811452}), true);
  assert.equal(maySignIn('github', {id: '350811452'}), true);
  assert.equal(maySignIn('github', {id: 1}), false);
  assert.equal(maySignIn('google', {id: 350811452}), false);
  assert.equal(maySignIn('github', undefined), false);
  assert.equal(isOwnerId(undefined), false);
});
test('certificates and skills accept any honest issuer without invented qualifications', () => {
  for (const issuer of ['Google Cloud', 'Anthropic / Claude', 'IBM', 'Self-directed', 'Another source']) assert.equal(parseCredential(form({issuer})).issuer, issuer);
  assert.equal(parseCredential(form({kind: 'skill', url: '', date: ''})).kind, 'skill');
  assert.equal(parseCredential(form()).published, false);
  assert.equal(parseCredential(form({published: 'true'})).published, true);
});
test('unsafe links, malformed dates, and invalid form values are rejected', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'http://example.com', 'https://user:secret@example.com', '/relative']) assert.throws(() => parseCredential(form({url})));
  for (const date of ['2026-00', '2026-13', 'tomorrow']) assert.throws(() => parseCredential(form({date})));
  assert.throws(() => parseCredential(form({kind: 'award'})));
  assert.throws(() => parseCredential(form({title: ' '})));
  assert.throws(() => parseCredential(form({published: 'yes'})));
  assert.throws(() => parseCredential(form({description: 'x'.repeat(601)})));
});
test('public metadata never reveals storage paths or private record fields', () => {
  const entry: Credential = {...parseCredential(form()), id: 'test-id', file: {pathname: 'private-path', type: 'application/pdf', size: 123}, createdAt: 'private-time', updatedAt: 'private-revision'};
  const value = toPublicCredential(entry);
  assert.equal(value.hasFile, true);
  assert.equal(value.fileType, 'application/pdf');
  for (const field of ['file', 'published', 'createdAt', 'updatedAt']) assert.equal(field in value, false);
  assert.equal(JSON.stringify(value).includes('private-path'), false);
});
test('upload types come from file bytes rather than filename or declared MIME type', () => {
  assert.equal(detectUpload(Buffer.from('%PDF-1.7\n')), 'pdf');
  assert.equal(detectUpload(Buffer.from([137,80,78,71,13,10,26,10])), 'image');
  assert.equal(detectUpload(Buffer.from('<svg onload="alert(1)"></svg>')), null);
  assert.equal(detectUpload(Buffer.from('<html>not a pdf</html>')), null);
});
