import type {
  AIProvider,
  AIProviderCredentialRecord,
  SocialConnectionRecord,
  SocialProvider
} from './credentialTypes';

/**
 * Storage abstraction for BYOK credentials, social connections, and app
 * fallback usage counters. Two implementations:
 *  - InMemoryCredentialStore: local dev / this sandbox. Not persistent
 *    across restarts, not shared across instances.
 *  - FirestoreCredentialStore: Cloud Run target. Firestore was chosen over
 *    Cloud SQL because it needs zero extra infra (no VPC connector, no
 *    connection pooling) to run from a stateless Cloud Run service and
 *    scales to zero the same way Cloud Run does.
 * Per-user BYOK keys live here (encrypted), NOT in Secret Manager —
 * Secret Manager is reserved for the application's own infra secrets
 * (GEMINI_API_KEY fallback, OAuth client secrets, CREDENTIAL_ENCRYPTION_KEY).
 */
export interface CredentialStore {
  getAICredential(userId: string, provider: AIProvider): Promise<AIProviderCredentialRecord | null>;
  listAICredentials(userId: string): Promise<AIProviderCredentialRecord[]>;
  upsertAICredential(record: AIProviderCredentialRecord): Promise<void>;
  removeAICredential(userId: string, provider: AIProvider): Promise<void>;

  getSocialConnection(userId: string, provider: SocialProvider): Promise<SocialConnectionRecord | null>;
  listSocialConnections(userId: string): Promise<SocialConnectionRecord[]>;
  upsertSocialConnection(record: SocialConnectionRecord): Promise<void>;
  removeSocialConnection(userId: string, provider: SocialProvider): Promise<void>;

  /** Returns the usage count for userId on `day` AFTER incrementing. */
  incrementFallbackUsage(userId: string, day: string): Promise<number>;
  getFallbackUsage(userId: string, day: string): Promise<number>;
}

function aiKey(userId: string, provider: AIProvider) {
  return `${userId}::${provider}`;
}

function socialKey(userId: string, provider: SocialProvider) {
  return `${userId}::${provider}`;
}

export class InMemoryCredentialStore implements CredentialStore {
  private aiCredentials = new Map<string, AIProviderCredentialRecord>();
  private socialConnections = new Map<string, SocialConnectionRecord>();
  private fallbackUsage = new Map<string, number>();

  async getAICredential(userId: string, provider: AIProvider) {
    return this.aiCredentials.get(aiKey(userId, provider)) ?? null;
  }

  async listAICredentials(userId: string) {
    return [...this.aiCredentials.values()].filter(r => r.ownerUserId === userId);
  }

  async upsertAICredential(record: AIProviderCredentialRecord) {
    this.aiCredentials.set(aiKey(record.ownerUserId, record.provider), record);
  }

  async removeAICredential(userId: string, provider: AIProvider) {
    this.aiCredentials.delete(aiKey(userId, provider));
  }

  async getSocialConnection(userId: string, provider: SocialProvider) {
    return this.socialConnections.get(socialKey(userId, provider)) ?? null;
  }

  async listSocialConnections(userId: string) {
    return [...this.socialConnections.values()].filter(r => r.ownerUserId === userId);
  }

  async upsertSocialConnection(record: SocialConnectionRecord) {
    this.socialConnections.set(socialKey(record.ownerUserId, record.provider), record);
  }

  async removeSocialConnection(userId: string, provider: SocialProvider) {
    this.socialConnections.delete(socialKey(userId, provider));
  }

  async incrementFallbackUsage(userId: string, day: string) {
    const key = `${userId}::${day}`;
    const next = (this.fallbackUsage.get(key) ?? 0) + 1;
    this.fallbackUsage.set(key, next);
    return next;
  }

  async getFallbackUsage(userId: string, day: string) {
    return this.fallbackUsage.get(`${userId}::${day}`) ?? 0;
  }
}

/**
 * Firestore-backed implementation for Cloud Run. Uses the Firestore Node
 * client with Application Default Credentials (the Cloud Run service
 * account) — no key file, no credentials in env vars.
 *
 * NOTE: this class has not been exercised against a live Firestore instance
 * in this environment (no Google Cloud project/credentials available here).
 * Its correctness is covered by unit tests against the same CredentialStore
 * interface as InMemoryCredentialStore, not by integration testing. Treat
 * "works against real Firestore" as UNKNOWN until verified in a real GCP
 * project — see the deployment report.
 */
export class FirestoreCredentialStore implements CredentialStore {
  private dbPromise: Promise<any>;

  constructor() {
    this.dbPromise = import('@google-cloud/firestore').then(({ Firestore }) => new Firestore());
  }

  private async db() {
    return this.dbPromise;
  }

  async getAICredential(userId: string, provider: AIProvider) {
    const db = await this.db();
    const doc = await db.collection('aiCredentials').doc(aiKey(userId, provider)).get();
    return doc.exists ? (doc.data() as AIProviderCredentialRecord) : null;
  }

  async listAICredentials(userId: string) {
    const db = await this.db();
    const snap = await db.collection('aiCredentials').where('ownerUserId', '==', userId).get();
    return snap.docs.map((d: any) => d.data() as AIProviderCredentialRecord);
  }

  async upsertAICredential(record: AIProviderCredentialRecord) {
    const db = await this.db();
    await db.collection('aiCredentials').doc(aiKey(record.ownerUserId, record.provider)).set(record);
  }

  async removeAICredential(userId: string, provider: AIProvider) {
    const db = await this.db();
    await db.collection('aiCredentials').doc(aiKey(userId, provider)).delete();
  }

  async getSocialConnection(userId: string, provider: SocialProvider) {
    const db = await this.db();
    const doc = await db.collection('socialConnections').doc(socialKey(userId, provider)).get();
    return doc.exists ? (doc.data() as SocialConnectionRecord) : null;
  }

  async listSocialConnections(userId: string) {
    const db = await this.db();
    const snap = await db.collection('socialConnections').where('ownerUserId', '==', userId).get();
    return snap.docs.map((d: any) => d.data() as SocialConnectionRecord);
  }

  async upsertSocialConnection(record: SocialConnectionRecord) {
    const db = await this.db();
    await db.collection('socialConnections').doc(socialKey(record.ownerUserId, record.provider)).set(record);
  }

  async removeSocialConnection(userId: string, provider: SocialProvider) {
    const db = await this.db();
    await db.collection('socialConnections').doc(socialKey(userId, provider)).delete();
  }

  async incrementFallbackUsage(userId: string, day: string) {
    const db = await this.db();
    const ref = db.collection('fallbackUsage').doc(`${userId}::${day}`);
    const result = await db.runTransaction(async (tx: any) => {
      const doc = await tx.get(ref);
      const next = (doc.exists ? doc.data().count : 0) + 1;
      tx.set(ref, { userId, day, count: next });
      return next;
    });
    return result;
  }

  async getFallbackUsage(userId: string, day: string) {
    const db = await this.db();
    const doc = await db.collection('fallbackUsage').doc(`${userId}::${day}`).get();
    return doc.exists ? doc.data().count : 0;
  }
}

let singleton: CredentialStore | null = null;

export function getCredentialStore(): CredentialStore {
  if (singleton) return singleton;

  const useFirestore = !!process.env.GOOGLE_CLOUD_PROJECT || process.env.FIRESTORE_ENABLED === 'true';

  if (useFirestore) {
    singleton = new FirestoreCredentialStore();
  } else {
    console.warn(
      '[credentialStore] Using InMemoryCredentialStore — data does not persist across restarts and is not shared across instances. Set GOOGLE_CLOUD_PROJECT to use Firestore.'
    );
    singleton = new InMemoryCredentialStore();
  }

  return singleton;
}

/** Test-only: force a fresh singleton (e.g. swap store implementation). */
export function __resetCredentialStoreForTests(store: CredentialStore) {
  singleton = store;
}
