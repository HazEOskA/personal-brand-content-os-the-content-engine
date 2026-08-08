import type { EncryptedPayload } from './crypto';

export type AIProvider = 'gemini' | 'openai' | 'anthropic';

export const AI_PROVIDERS: AIProvider[] = ['gemini', 'openai', 'anthropic'];

export type ValidationStatus =
  | 'CONNECTED'
  | 'INVALID_KEY'
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'VALIDATION_UNKNOWN';

export type CredentialSource = 'USER_KEY' | 'WORKSPACE_KEY' | 'APPLICATION_FALLBACK' | 'NOT_CONFIGURED';

/** Persisted record — the decrypted key never lives in this shape at rest. */
export interface AIProviderCredentialRecord {
  ownerUserId: string;
  provider: AIProvider;
  encryptedCredential: EncryptedPayload;
  credentialFingerprint: string;
  createdAt: string;
  updatedAt: string;
  lastValidatedAt: string | null;
  validationStatus: ValidationStatus;
}

/** What the frontend is allowed to see — no secret material, ever. */
export interface AIProviderCredentialPublic {
  provider: AIProvider;
  configured: boolean;
  fingerprint: string | null;
  validationStatus: ValidationStatus;
  lastValidatedAt: string | null;
  updatedAt: string | null;
}

export type SocialProvider = 'linkedin' | 'x' | 'github' | 'google' | 'instagram';

export interface SocialConnectionRecord {
  ownerUserId: string;
  provider: SocialProvider;
  connected: boolean;
  username: string;
  displayName: string;
  avatarUrl: string;
  connectedAt: string;
}

export interface ResolvedCredential {
  source: CredentialSource;
  provider: AIProvider;
  apiKey: string | null;
  status: ValidationStatus;
}
