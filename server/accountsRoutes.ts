import express from 'express';
import { asyncHandler } from './asyncHandler';
import { encryptSecret, fingerprint, isEncryptionConfigured } from './crypto';
import type { CredentialStore } from './credentialStore';
import { AI_PROVIDERS, type AIProvider, type AIProviderCredentialPublic } from './credentialTypes';
import { validateProviderKey } from './providerValidation';

function isAIProvider(value: string): value is AIProvider {
  return (AI_PROVIDERS as string[]).includes(value);
}

function toPublic(record: Awaited<ReturnType<CredentialStore['getAICredential']>>, provider: AIProvider): AIProviderCredentialPublic {
  if (!record) {
    return {
      provider,
      configured: false,
      fingerprint: null,
      validationStatus: 'NOT_CONFIGURED',
      lastValidatedAt: null,
      updatedAt: null
    };
  }
  return {
    provider,
    configured: true,
    fingerprint: record.credentialFingerprint,
    validationStatus: record.validationStatus,
    lastValidatedAt: record.lastValidatedAt,
    updatedAt: record.updatedAt
  };
}

export function createAccountsRoutes(store: CredentialStore) {
  const router = express.Router();

  // Combined view for the "Konta" modal: social connections + AI provider status.
  router.get('/api/accounts/summary', asyncHandler(async (req, res) => {
    const [social, aiRecords] = await Promise.all([
      store.listSocialConnections(req.userId),
      Promise.all(AI_PROVIDERS.map(p => store.getAICredential(req.userId, p)))
    ]);

    const aiProviders = AI_PROVIDERS.map((provider, idx) => toPublic(aiRecords[idx], provider));

    return res.json({ social, aiProviders });
  }));

  router.post('/api/accounts/ai-keys/:provider', asyncHandler(async (req, res) => {
    const provider = req.params.provider;
    if (!isAIProvider(provider)) {
      return res.status(400).json({ error: 'Nieznany dostawca AI' });
    }

    const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    if (!apiKey) {
      return res.status(400).json({ error: 'Brak klucza API' });
    }

    if (!isEncryptionConfigured()) {
      // A missing CREDENTIAL_ENCRYPTION_KEY must never crash the process —
      // it did, once, before this check existed: encryptSecret() threw
      // inside an async handler with nothing to catch it, which took down
      // every route on the server, not just this one. Fail this one
      // request instead.
      console.error('[accountsRoutes] CREDENTIAL_ENCRYPTION_KEY is not set — refusing to store a BYOK key.');
      return res.status(503).json({ error: 'ENCRYPTION_NOT_CONFIGURED' });
    }

    try {
      const status = await validateProviderKey(provider, apiKey);

      // Only persist when the key is confirmed working, or when we genuinely
      // couldn't check (provider outage/rate limit) — never on a confirmed bad key.
      if (status === 'INVALID_KEY') {
        return res.json({
          provider,
          configured: false,
          fingerprint: null,
          validationStatus: status,
          lastValidatedAt: new Date().toISOString(),
          updatedAt: null
        } satisfies AIProviderCredentialPublic);
      }

      const now = new Date().toISOString();
      const existing = await store.getAICredential(req.userId, provider);

      await store.upsertAICredential({
        ownerUserId: req.userId,
        provider,
        encryptedCredential: encryptSecret(apiKey),
        credentialFingerprint: fingerprint(apiKey),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        lastValidatedAt: now,
        validationStatus: status
      });

      return res.json({
        provider,
        configured: true,
        fingerprint: fingerprint(apiKey),
        validationStatus: status,
        lastValidatedAt: now,
        updatedAt: now
      } satisfies AIProviderCredentialPublic);
    } catch (err) {
      console.error('[accountsRoutes] Failed to save AI provider key:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'VALIDATION_UNKNOWN' });
    }
  }));

  router.delete('/api/accounts/ai-keys/:provider', asyncHandler(async (req, res) => {
    const provider = req.params.provider;
    if (!isAIProvider(provider)) {
      return res.status(400).json({ error: 'Nieznany dostawca AI' });
    }
    await store.removeAICredential(req.userId, provider);
    return res.json({ success: true });
  }));

  return router;
}
