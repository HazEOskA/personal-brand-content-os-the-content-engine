import { decryptSecret } from './crypto';
import type { CredentialStore } from './credentialStore';
import type { AIProvider, ResolvedCredential } from './credentialTypes';

const DEFAULT_DAILY_FALLBACK_LIMIT = 20;

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function fallbackAllowed(provider: AIProvider): boolean {
  // Only Gemini has an application-owned fallback key in this deployment.
  if (provider !== 'gemini') return false;
  if (process.env.ALLOW_APP_FALLBACK !== 'true') return false;
  return !!process.env.GEMINI_API_KEY;
}

function dailyLimit(): number {
  const raw = Number(process.env.APP_FALLBACK_DAILY_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_DAILY_FALLBACK_LIMIT;
}

/**
 * Credential precedence:
 *   1. USER_KEY            - the caller's own BYOK credential, if they set one up
 *   2. WORKSPACE_KEY        - not implemented; this app has no workspace concept
 *   3. APPLICATION_FALLBACK - only if ALLOW_APP_FALLBACK=true and under quota
 *   4. NOT_CONFIGURED
 *
 * If the user has configured a key for this provider but it's not currently
 * valid, we do NOT fall through to the app fallback — that would silently
 * spend the app owner's quota on a request the user explicitly opted to pay
 * for themselves. We report the real status instead.
 */
export async function resolveProviderCredential(
  store: CredentialStore,
  userId: string,
  provider: AIProvider
): Promise<ResolvedCredential> {
  const userRecord = await store.getAICredential(userId, provider);

  if (userRecord) {
    if (userRecord.validationStatus === 'CONNECTED') {
      try {
        const apiKey = decryptSecret(userRecord.encryptedCredential);
        return { source: 'USER_KEY', provider, apiKey, status: 'CONNECTED' };
      } catch {
        return { source: 'USER_KEY', provider, apiKey: null, status: 'VALIDATION_UNKNOWN' };
      }
    }
    return { source: 'USER_KEY', provider, apiKey: null, status: userRecord.validationStatus };
  }

  // No workspace model exists in this app yet — WORKSPACE_KEY tier is a no-op.

  if (fallbackAllowed(provider)) {
    const day = utcDay();
    const currentUsage = await store.getFallbackUsage(userId, day);
    if (currentUsage >= dailyLimit()) {
      return { source: 'APPLICATION_FALLBACK', provider, apiKey: null, status: 'RATE_LIMITED' };
    }
    await store.incrementFallbackUsage(userId, day);
    return {
      source: 'APPLICATION_FALLBACK',
      provider,
      apiKey: process.env.GEMINI_API_KEY as string,
      status: 'CONNECTED'
    };
  }

  return { source: 'NOT_CONFIGURED', provider, apiKey: null, status: 'NOT_CONFIGURED' };
}
