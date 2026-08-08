import crypto from 'crypto';

/**
 * Application-level envelope for encrypting BYOK credentials before they hit
 * the datastore. Key comes from CREDENTIAL_ENCRYPTION_KEY (32 raw bytes,
 * base64-encoded) which in production is sourced from Google Secret Manager
 * and injected into Cloud Run as an env var — never committed, never logged.
 *
 * This is application-managed AES-256-GCM rather than a Cloud KMS call per
 * credential: KMS envelope encryption is a valid upgrade (swap getDataKey()
 * for a KMS decrypt call) but isn't required to satisfy "encrypted at rest"
 * for a per-user secret store, and avoids a network round trip per key op.
 */

const ALGO = 'aes-256-gcm';
const IV_LENGTH = 12;

export interface EncryptedPayload {
  ciphertext: string; // base64
  iv: string; // base64
  authTag: string; // base64
}

let cachedKey: Buffer | null = null;

function getDataKey(): Buffer {
  if (cachedKey) return cachedKey;

  const raw = process.env.CREDENTIAL_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      'CREDENTIAL_ENCRYPTION_KEY is not set. Refusing to store or read credentials without an encryption key.'
    );
  }

  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) {
    throw new Error('CREDENTIAL_ENCRYPTION_KEY must decode to exactly 32 bytes (AES-256).');
  }

  cachedKey = key;
  return key;
}

export function isEncryptionConfigured(): boolean {
  return !!process.env.CREDENTIAL_ENCRYPTION_KEY;
}

export function encryptSecret(plaintext: string): EncryptedPayload {
  const key = getDataKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64')
  };
}

export function decryptSecret(payload: EncryptedPayload): string {
  const key = getDataKey();
  const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(payload.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final()
  ]);
  return plaintext.toString('utf8');
}

/**
 * Safe-to-display fingerprint, e.g. "••••••••ab12". Never derive this from
 * an already-decrypted value in a log statement — callers should compute it
 * once at write time and store it alongside the encrypted payload.
 */
export function fingerprint(secret: string): string {
  const tail = secret.slice(-4);
  return `${'•'.repeat(8)}${tail}`;
}
