export type AIProvider = 'gemini' | 'openai' | 'anthropic';
export const AI_PROVIDERS: AIProvider[] = ['gemini', 'openai', 'anthropic'];

export type ValidationStatus =
  | 'CONNECTED'
  | 'INVALID_KEY'
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'VALIDATION_UNKNOWN';

export interface AIProviderStatus {
  provider: AIProvider;
  configured: boolean;
  fingerprint: string | null;
  validationStatus: ValidationStatus;
  lastValidatedAt: string | null;
  updatedAt: string | null;
}

export interface SocialConnection {
  provider: 'linkedin' | 'x' | 'github' | 'google' | 'instagram';
  connected: boolean;
  username: string;
  displayName: string;
  avatarUrl: string;
  connectedAt: string;
}

export interface AccountsSummary {
  social: SocialConnection[];
  aiProviders: AIProviderStatus[];
}

export async function fetchAccountsSummary(): Promise<AccountsSummary> {
  const res = await fetch('/api/accounts/summary');
  if (!res.ok) throw new Error('Nie udało się pobrać stanu kont');
  return res.json();
}

export async function saveAIKey(provider: AIProvider, apiKey: string): Promise<AIProviderStatus> {
  const res = await fetch(`/api/accounts/ai-keys/${provider}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey })
  });
  return res.json();
}

export async function removeAIKey(provider: AIProvider): Promise<void> {
  await fetch(`/api/accounts/ai-keys/${provider}`, { method: 'DELETE' });
}

export async function disconnectSocial(provider: string): Promise<void> {
  await fetch('/api/social/disconnect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider })
  });
}

export async function getSocialAuthUrl(provider: string): Promise<{ url: string; configured: boolean }> {
  const res = await fetch(`/api/auth/${provider}/url`);
  return res.json();
}
