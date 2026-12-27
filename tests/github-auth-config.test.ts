import {test} from 'node:test';
import assert from 'node:assert/strict';
import {githubOAuthConfig} from '../lib/github-auth-config';

test('standard GitHub credentials override an optional existing-secret alias', () => {
  assert.deepEqual(githubOAuthConfig({AUTH_GITHUB_ID:'client-id',AUTH_GITHUB_SECRET:'standard-secret',AUTH_GITHUB_SECRET_ENV:'EXISTING_SECRET',EXISTING_SECRET:'existing-secret'}), {clientId:'client-id',clientSecret:'standard-secret'});
});
test('an explicit server-side alias can supply an existing protected secret', () => {
  assert.deepEqual(githubOAuthConfig({AUTH_GITHUB_ID:'client-id',AUTH_GITHUB_SECRET_ENV:'EXISTING_SECRET',EXISTING_SECRET:'existing-secret'}), {clientId:'client-id',clientSecret:'existing-secret'});
  assert.equal(githubOAuthConfig({AUTH_GITHUB_SECRET_ENV:'MISSING'}).clientSecret, undefined);
  assert.equal(githubOAuthConfig({UNRELATED_SECRET:'not-selected'}).clientSecret, undefined);
});
