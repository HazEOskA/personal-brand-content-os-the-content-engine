import express from 'express';
import { encryptSecret, fingerprint } from './crypto';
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
  router.get('/api/accounts/summary', async (req, res) => {
    const [social, aiRecords] = await Promise.all([
      store.listSocialConnections(req.userId),
      Promise.all(AI_PROVIDERS.map(p => store.getAICredential(req.userId, p)))
    ]);

    const aiProviders = AI_PROVIDERS.map((provider, idx) => toPublic(aiRecords[idx], provider));

    return res.json({ social, aiProviders });
  });

  router.post('/api/accounts/ai-keys/:provider', async (req, res) => {
    const provider = req.params.provider;
    if (!isAIProvider(provider)) {
      return res.status(400).json({ error: 'Nieznany dostawca AI' });
    }

    const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    if (!apiKey) {
      return res.status(400).json({ error: 'Brak klucza API' });
    }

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
  });

  router.delete('/api/accounts/ai-keys/:provider', async (req, res) => {
    const provider = req.params.provider;
    if (!isAIProvider(provider)) {
      return res.status(400).json({ error: 'Nieznany dostawca AI' });
    }
    await store.removeAICredential(req.userId, provider);
    return res.json({ success: true });
  });

  return router;
}
