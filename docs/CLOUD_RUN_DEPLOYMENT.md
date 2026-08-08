# Cloud Run deployment

This app is a single Express server (`server.ts`, built to `dist/server.cjs`)
serving the built Vite frontend and the API. That's a straightforward fit
for Cloud Run — one container, stateless, scales to zero. No Cloud SQL, no
VPC connector: per-user BYOK credentials and social connections live in
Firestore (Native mode), which Cloud Run reaches over the default network
using the service's own identity.

No `gcloud` access exists in the environment these files were written in, so
none of the commands below have been run. This is prepared, not deployed.

## 1. One-time project setup

```sh
PROJECT_ID=your-project-id
REGION=europe-central2   # pick the region closest to your users

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com

# Firestore database (Native mode), once per project
gcloud firestore databases create --location="$REGION" --type=firestore-native
```

## 2. Service account (least privilege)

Don't deploy with the default compute service account or an Editor/Owner
role. Create a dedicated one scoped to exactly what this app touches:
Firestore read/write and Secret Manager read of its own secrets.

```sh
gcloud iam service-accounts create content-os-run \
  --display-name="Content OS Cloud Run runtime"

SA_EMAIL="content-os-run@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/datastore.user"
```

Secret Manager access is granted per-secret in step 3, not project-wide.

## 3. Secrets

Application-owned infrastructure secrets only. User BYOK keys are NOT put
here — they go through `/api/accounts/ai-keys/:provider` and land encrypted
in Firestore (see `server/crypto.ts`, `server/credentialStore.ts`).

| Secret name              | Used for                                             | Required? |
|---------------------------|-------------------------------------------------------|-----------|
| `CREDENTIAL_ENCRYPTION_KEY` | AES-256-GCM key (32 raw bytes, base64) for encrypting BYOK keys at rest | Yes |
| `GEMINI_API_KEY`          | Application-owned fallback key for free/limited mode  | Only if `ALLOW_APP_FALLBACK=true` |
| `LINKEDIN_CLIENT_SECRET`  | LinkedIn OAuth app secret                             | Only if LinkedIn OAuth is enabled |
| `X_CLIENT_SECRET`         | X OAuth app secret                                    | Only if X OAuth is enabled |
| `GITHUB_CLIENT_SECRET`    | GitHub OAuth app secret (token exchange is implemented for GitHub) | Only if GitHub OAuth is enabled |

Generate the encryption key locally, never in a script or committed file:

```sh
openssl rand -base64 32 | tr -d '\n' | gcloud secrets create credential-encryption-key --data-file=-

printf '%s' "$YOUR_GEMINI_KEY" | gcloud secrets create gemini-api-key --data-file=-
printf '%s' "$YOUR_LINKEDIN_SECRET" | gcloud secrets create linkedin-client-secret --data-file=-
```

Grant the runtime service account access to only the secrets it needs:

```sh
for secret in credential-encryption-key gemini-api-key linkedin-client-secret; do
  gcloud secrets add-iam-policy-binding "$secret" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/secretmanager.secretAccessor"
done
```

## 4. Build and deploy

```sh
gcloud artifacts repositories create content-os \
  --repository-format=docker --location="$REGION"

IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/content-os/app:$(git rev-parse --short HEAD)"

gcloud builds submit --tag "$IMAGE"

gcloud run deploy content-os \
  --image="$IMAGE" \
  --region="$REGION" \
  --service-account="$SA_EMAIL" \
  --allow-unauthenticated \
  --set-env-vars="APP_URL=https://content-os-<hash>-<region>.a.run.app,ALLOW_APP_FALLBACK=false" \
  --set-secrets="CREDENTIAL_ENCRYPTION_KEY=credential-encryption-key:latest,GEMINI_API_KEY=gemini-api-key:latest,LINKEDIN_CLIENT_SECRET=linkedin-client-secret:latest"
```

`APP_URL` should be set to the service's actual Cloud Run URL (or custom
domain) once known — it's how `server/socialRoutes.ts` builds a canonical,
non-localhost OAuth redirect URI (`getOAuthRedirectUri`). Cloud Run gives
you the URL after the first deploy; redeploy with `--update-env-vars` once
you have it, or attach a custom domain first.

`GOOGLE_CLOUD_PROJECT` is set automatically by Cloud Run — that's what
`server/credentialStore.ts` checks to switch from the in-memory store to
Firestore, so nothing extra is needed for that.

## 5. OAuth callback URLs to register with each provider

Every social provider's OAuth app settings need this exact URL added as an
authorized redirect (see `server/socialRoutes.ts`, `getOAuthRedirectUri`):

```
https://<your-cloud-run-url>/auth/callback
```

There's a single shared callback route for all providers — it disambiguates
by `state`/`provider` query param, not by path. Only GitHub currently
exchanges the OAuth `code` for a real access token server-side; LinkedIn,
X, Google and Instagram record the connection but don't complete a live
token exchange yet (pre-existing scope in this repo, not part of this
change) — see "Remaining Risks" in the change report.

## 6. Cost / quota protection for the app fallback key

`ALLOW_APP_FALLBACK` defaults to unset (disabled). If you turn it on, the
Gemini fallback key is shared across every visitor who hasn't added their
own key, capped at `APP_FALLBACK_DAILY_LIMIT` (default 20) requests per
anonymous session per UTC day, tracked in Firestore
(`server/providerResolver.ts`, `CredentialStore.incrementFallbackUsage`).
This is a per-anonymous-session cap, not a global one — it stops a single
visitor from draining the key, not a coordinated abuse campaign. Put Cloud
Armor or a WAF in front if this app fallback is exposed publicly at scale.
