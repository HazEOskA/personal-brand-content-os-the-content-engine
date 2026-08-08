import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Express 4 does not catch rejected promises from async route handlers —
 * an unhandled rejection there becomes an uncaught exception that crashes
 * the whole process (confirmed: a missing CREDENTIAL_ENCRYPTION_KEY did
 * exactly this once). Wrap every async handler with this so a thrown error
 * always reaches the global error middleware in server.ts instead.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
