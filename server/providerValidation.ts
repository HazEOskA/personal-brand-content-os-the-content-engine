import { GoogleGenAI } from '@google/genai';
import type { AIProvider, ValidationStatus } from './credentialTypes';

/**
 * Only Gemini has an actual generation integration in this repo
 * (src/services/aiService.ts -> /api/extract etc. via @google/genai).
 * OpenAI and Anthropic are BYOK-storable and key-validated here, but no
 * generation code path calls them yet — adding those SDKs/integrations is
 * out of scope until the app actually generates content through them.
 * Validation uses plain `fetch` for those two so we don't pull in an SDK
 * we don't otherwise use.
 */

const VALIDATION_TIMEOUT_MS = 8000;

function withTimeout(ms: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cancel: () => clearTimeout(timer) };
}

async function validateGemini(apiKey: string): Promise<ValidationStatus> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const pager = await ai.models.list({ config: { pageSize: 1 } });
    // Accessing the first page is enough to prove the key authenticates.
    void pager;
    return 'CONNECTED';
  } catch (err: any) {
    const status = err?.status ?? err?.response?.status;
    if (status === 401 || status === 403) return 'INVALID_KEY';
    if (status === 429) return 'RATE_LIMITED';
    if (status) return 'PROVIDER_UNAVAILABLE';
    return 'VALIDATION_UNKNOWN';
  }
}

async function validateOpenAI(apiKey: string): Promise<ValidationStatus> {
  const { signal, cancel } = withTimeout(VALIDATION_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal
    });
    if (res.ok) return 'CONNECTED';
    if (res.status === 401 || res.status === 403) return 'INVALID_KEY';
    if (res.status === 429) return 'RATE_LIMITED';
    return 'PROVIDER_UNAVAILABLE';
  } catch {
    return 'VALIDATION_UNKNOWN';
  } finally {
    cancel();
  }
}

async function validateAnthropic(apiKey: string): Promise<ValidationStatus> {
  const { signal, cancel } = withTimeout(VALIDATION_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.anthropic.com/v1/models', {
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      signal
    });
    if (res.ok) return 'CONNECTED';
    if (res.status === 401 || res.status === 403) return 'INVALID_KEY';
    if (res.status === 429) return 'RATE_LIMITED';
    return 'PROVIDER_UNAVAILABLE';
  } catch {
    return 'VALIDATION_UNKNOWN';
  } finally {
    cancel();
  }
}

export async function validateProviderKey(provider: AIProvider, apiKey: string): Promise<ValidationStatus> {
  if (!apiKey || apiKey.trim().length < 8) return 'INVALID_KEY';

  switch (provider) {
    case 'gemini':
      return validateGemini(apiKey);
    case 'openai':
      return validateOpenAI(apiKey);
    case 'anthropic':
      return validateAnthropic(apiKey);
    default:
      return 'VALIDATION_UNKNOWN';
  }
}
