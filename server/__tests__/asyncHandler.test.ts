import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asyncHandler } from '../asyncHandler';

/**
 * Regression test for the crash: encryptSecret() threw synchronously inside
 * an async route handler with no try/catch, which became an unhandled
 * promise rejection and took the whole Node process down — not just that
 * one request. asyncHandler must always route a throw to next(err) instead.
 */
test('asyncHandler forwards a thrown error to next() instead of letting it become an unhandled rejection', async () => {
  const handler = asyncHandler(async () => {
    throw new Error('boom');
  });

  let forwardedError: unknown;
  const next = (err: unknown) => {
    forwardedError = err;
  };

  await new Promise<void>(resolve => {
    handler({} as any, {} as any, (err?: unknown) => {
      next(err);
      resolve();
    });
  });

  assert.ok(forwardedError instanceof Error);
  assert.equal((forwardedError as Error).message, 'boom');
});

test('asyncHandler does not call next() when the handler succeeds', async () => {
  const handler = asyncHandler(async (_req, res) => {
    (res as any).ok = true;
  });

  let nextCalled = false;
  const res = {} as any;

  handler({} as any, res, ((err?: unknown) => {
    if (err !== undefined) nextCalled = true;
  }) as any);

  // Let the handler's promise and the .catch() microtask both settle.
  await new Promise(resolve => setTimeout(resolve, 10));

  assert.equal(nextCalled, false);
  assert.equal(res.ok, true);
});
