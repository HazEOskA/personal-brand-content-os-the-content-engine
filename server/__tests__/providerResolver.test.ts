import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';

before(() => {
  process.env.CREDENTIAL_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');
});

let InMemoryCredentialStore: typeof import('../credentialStore').InMemoryCredentialStore;
let resolveProviderCredential: typeof import('../providerResolver').resolveProviderCredential;
let encryptSecret: typeof import('../crypto').encryptSecret;

before(async () => {
  ({ InMemoryCredentialStore } = await import('../credentialStore'));
  ({ resolveProviderCredential } = await import('../providerResolver'));
  ({ encryptSecret } = await import('../crypto'));
});

beforeEach(() => {
  delete process.env.ALLOW_APP_FALLBACK;
  delete process.env.GEMINI_API_KEY;
  delete process.env.APP_FALLBACK_DAILY_LIMIT;
});

test('returns NOT_CONFIGURED when no user key and fallback disabled', async () => {
  const store = new InMemoryCredentialStore();
  const result = await resolveProviderCredential(store, 'user-1', 'gemini');
  assert.equal(result.source, 'NOT_CONFIGURED');
  assert.equal(result.apiKey, null);
});

test('never falls back for openai/anthropic even if fallback is enabled (gemini-only fallback)', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  const store = new InMemoryCredentialStore();
  const result = await resolveProviderCredential(store, 'user-1', 'openai');
  assert.equal(result.source, 'NOT_CONFIGURED');
});

test('uses APPLICATION_FALLBACK when enabled, key set, and no user key exists', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  const store = new InMemoryCredentialStore();
  const result = await resolveProviderCredential(store, 'user-1', 'gemini');
  assert.equal(result.source, 'APPLICATION_FALLBACK');
  assert.equal(result.apiKey, 'app-owned-key');
  assert.equal(result.status, 'CONNECTED');
});

test('APPLICATION_FALLBACK stops once the daily limit is hit', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  process.env.APP_FALLBACK_DAILY_LIMIT = '2';
  const store = new InMemoryCredentialStore();

  const first = await resolveProviderCredential(store, 'user-1', 'gemini');
  const second = await resolveProviderCredential(store, 'user-1', 'gemini');
  const third = await resolveProviderCredential(store, 'user-1', 'gemini');

  assert.equal(first.status, 'CONNECTED');
  assert.equal(second.status, 'CONNECTED');
  assert.equal(third.source, 'APPLICATION_FALLBACK');
  assert.equal(third.status, 'RATE_LIMITED');
  assert.equal(third.apiKey, null);
});

test('a different user gets their own fallback quota', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  process.env.APP_FALLBACK_DAILY_LIMIT = '1';
  const store = new InMemoryCredentialStore();

  await resolveProviderCredential(store, 'user-1', 'gemini');
  const otherUser = await resolveProviderCredential(store, 'user-2', 'gemini');
  assert.equal(otherUser.status, 'CONNECTED');
});

test('USER_KEY takes precedence over APPLICATION_FALLBACK and does not touch fallback quota', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  const store = new InMemoryCredentialStore();

  await store.upsertAICredential({
    ownerUserId: 'user-1',
    provider: 'gemini',
    encryptedCredential: encryptSecret('users-own-gemini-key'),
    credentialFingerprint: '••••••••abcd',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastValidatedAt: new Date().toISOString(),
    validationStatus: 'CONNECTED'
  });

  const result = await resolveProviderCredential(store, 'user-1', 'gemini');
  assert.equal(result.source, 'USER_KEY');
  assert.equal(result.apiKey, 'users-own-gemini-key');

  const usage = await store.getFallbackUsage('user-1', new Date().toISOString().slice(0, 10));
  assert.equal(usage, 0);
});

test('a user key on file but marked INVALID_KEY does not silently fall back to the app key', async () => {
  process.env.ALLOW_APP_FALLBACK = 'true';
  process.env.GEMINI_API_KEY = 'app-owned-key';
  const store = new InMemoryCredentialStore();

  await store.upsertAICredential({
    ownerUserId: 'user-1',
    provider: 'gemini',
    encryptedCredential: encryptSecret('a-bad-key'),
    credentialFingerprint: '••••••••bad0',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastValidatedAt: new Date().toISOString(),
    validationStatus: 'INVALID_KEY'
  });

  const result = await resolveProviderCredential(store, 'user-1', 'gemini');
  assert.equal(result.source, 'USER_KEY');
  assert.equal(result.apiKey, null);
  assert.equal(result.status, 'INVALID_KEY');

  const usage = await store.getFallbackUsage('user-1', new Date().toISOString().slice(0, 10));
  assert.equal(usage, 0, 'app fallback quota must not be spent when the user key was simply invalid');
});
