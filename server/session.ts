import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';

/**
 * There is no account/login system in this app. To key BYOK keys and social
 * connections per visitor without building full auth, each browser gets a
 * random, unguessable id in an HttpOnly cookie the first time it's seen.
 * This is NOT identity verification — it's a stable anonymous handle.
 * A real login system would replace `req.userId` with an authenticated user id.
 */
const COOKIE_NAME = 'cos_uid';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

declare module 'express-serve-static-core' {
  interface Request {
    userId: string;
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function sessionMiddleware(req: Request, res: Response, next: NextFunction) {
  const cookies = parseCookies(req.headers.cookie);
  let uid = cookies[COOKIE_NAME];

  if (!uid || !/^[a-f0-9-]{36}$/i.test(uid)) {
    uid = crypto.randomUUID();
    const secure = req.protocol === 'https' ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${uid}; Max-Age=${COOKIE_MAX_AGE_SECONDS}; Path=/; HttpOnly; SameSite=Lax${secure}`
    );
  }

  req.userId = uid;
  next();
}
