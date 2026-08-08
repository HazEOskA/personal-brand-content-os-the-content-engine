import express from 'express';
import { asyncHandler } from './asyncHandler';
import type { CredentialStore } from './credentialStore';
import type { SocialConnectionRecord, SocialProvider } from './credentialTypes';

/**
 * Social OAuth. Client ID/secret are application infrastructure secrets
 * (Secret Manager in production) — never confused with a user's own BYOK AI
 * key. The token this flow produces belongs to the connecting user, so every
 * read/write here is scoped by req.userId, not a shared process-global.
 */
export function createSocialRoutes(store: CredentialStore) {
  const router = express.Router();

  function getOAuthRedirectUri(req: express.Request): string {
    if (process.env.APP_URL) {
      const cleanAppUrl = process.env.APP_URL.replace(/\/$/, '');
      return `${cleanAppUrl}/auth/callback`;
    }
    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol || 'http';
    return `${protocol}://${host}/auth/callback`;
  }

  router.get('/api/auth/:provider/url', (req, res) => {
    const provider = req.params.provider.toLowerCase();
    const redirectUri = getOAuthRedirectUri(req);

    let clientEnvKey = `${provider.toUpperCase()}_CLIENT_ID`;
    if (provider === 'x') clientEnvKey = 'X_CLIENT_ID';
    const clientId = process.env[clientEnvKey];

    if (clientId) {
      let authUrl = '';
      if (provider === 'linkedin') {
        const params = new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          state: `linkedin_${Date.now()}`,
          scope: 'openid profile email w_member_social'
        });
        authUrl = `https://www.linkedin.com/oauth/v2/authorization?${params}`;
      } else if (provider === 'github') {
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          state: `github_${Date.now()}`,
          scope: 'read:user user:email'
        });
        authUrl = `https://github.com/login/oauth/authorize?${params}`;
      } else if (provider === 'x') {
        const params = new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: 'tweet.read tweet.write users.read offline.access',
          state: `x_${Date.now()}`,
          code_challenge: 'challenge',
          code_challenge_method: 'plain'
        });
        authUrl = `https://twitter.com/i/oauth2/authorize?${params}`;
      } else if (provider === 'google') {
        const params = new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: 'openid profile email https://www.googleapis.com/auth/youtube.readonly',
          state: `google_${Date.now()}`
        });
        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
      } else if (provider === 'instagram') {
        const params = new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: 'user_profile,user_media',
          state: `instagram_${Date.now()}`
        });
        authUrl = `https://api.instagram.com/oauth/authorize?${params}`;
      }

      if (authUrl) {
        return res.json({ url: authUrl, provider, configured: true, redirectUri });
      }
    }

    const helperUrl = `${redirectUri}?provider=${provider}&setup_required=true&redirect_uri=${encodeURIComponent(redirectUri)}`;
    return res.json({ url: helperUrl, provider, configured: false, redirectUri });
  });

  router.get(['/auth/callback', '/auth/callback/'], asyncHandler(async (req, res) => {
    const { code, state, provider: queryProvider, setup_required } = req.query;

    let provider = (queryProvider as string) || 'linkedin';
    if (state && typeof state === 'string') {
      if (state.startsWith('github_')) provider = 'github';
      else if (state.startsWith('linkedin_')) provider = 'linkedin';
      else if (state.startsWith('x_')) provider = 'x';
      else if (state.startsWith('google_')) provider = 'google';
      else if (state.startsWith('instagram_')) provider = 'instagram';
    }

    const redirectUri = getOAuthRedirectUri(req);

    // Only providers with a real, completed token exchange below are allowed
    // to produce a connected record. Everything else — no CLIENT_ID
    // configured, no code, or a provider we don't exchange tokens for yet —
    // must NOT be marked connected. Faking a connected placeholder account
    // here is exactly the "success" that was previously reported and was
    // false: the UI showed Connected while zero authorization with the real
    // provider had occurred.
    let verifiedProfile: { username: string; displayName: string; avatarUrl: string } | null = null;
    let exchangeError: string | null = null;

    if (code && typeof code === 'string') {
      if (provider === 'github' && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
        try {
          const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              client_id: process.env.GITHUB_CLIENT_ID,
              client_secret: process.env.GITHUB_CLIENT_SECRET,
              code,
              redirect_uri: redirectUri
            })
          });
          const tokenData: any = await tokenRes.json();
          if (tokenData.access_token) {
            const userRes = await fetch('https://api.github.com/user', {
              headers: { Authorization: `token ${tokenData.access_token}`, 'User-Agent': 'Content-OS' }
            });
            const ghUser: any = await userRes.json();
            if (ghUser?.login) {
              verifiedProfile = {
                username: `@${ghUser.login}`,
                displayName: ghUser.name || ghUser.login,
                avatarUrl: ghUser.avatar_url || ''
              };
            } else {
              exchangeError = 'GitHub did not return a user profile for this token.';
            }
          } else {
            exchangeError = tokenData.error_description || tokenData.error || 'GitHub token exchange did not return an access token.';
          }
        } catch (err) {
          exchangeError = err instanceof Error ? err.message : 'GitHub token exchange failed.';
          console.error('OAuth exchange error:', exchangeError);
        }
      } else if (provider !== 'github') {
        exchangeError = `Server-side token exchange for ${provider} is not implemented — a code was received but cannot be verified, so no connection was recorded.`;
      }
    }

    if (verifiedProfile) {
      const record: SocialConnectionRecord = {
        ownerUserId: req.userId,
        provider: provider as SocialProvider,
        connected: true,
        username: verifiedProfile.username,
        displayName: verifiedProfile.displayName,
        avatarUrl: verifiedProfile.avatarUrl,
        connectedAt: new Date().toISOString()
      };
      await store.upsertSocialConnection(record);
    }

    const setupRequired = !!setup_required || !process.env[`${provider.toUpperCase()}_CLIENT_ID`];

    res.send(`
    <!DOCTYPE html>
    <html lang="pl">
      <head>
        <meta charset="UTF-8">
        <title>Autoryzacja OAuth - Content OS</title>
        <style>
          body { background-color: #020617; color: #f8fafc; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; box-sizing: border-box; }
          .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 32px; max-width: 480px; width: 100%; text-align: center; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }
          .badge { background: rgba(6, 182, 212, 0.2); color: #22d3ee; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; display: inline-block; margin-bottom: 16px; }
          .badge.fail { background: rgba(248, 113, 113, 0.15); color: #fca5a5; }
          h2 { margin: 0 0 12px 0; color: #ffffff; font-size: 20px; }
          p { color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0; }
          .code-box { background: #020617; border: 1px solid #334155; border-radius: 8px; padding: 12px; font-family: monospace; font-size: 11px; color: #38bdf8; word-break: break-all; text-align: left; margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <div class="card">
          ${verifiedProfile ? `
            <span class="badge">Autoryzacja ${provider.toUpperCase()}</span>
            <h2>Konto Zostało Pomyślnie Połączone!</h2>
            <p>Twój profil <strong>${verifiedProfile.displayName} (${verifiedProfile.username})</strong> został zweryfikowany przez ${provider} i autoryzowany w aplikacji Content OS.</p>
          ` : `
            <span class="badge fail">${provider.toUpperCase()} — Brak Połączenia</span>
            <h2>Konto NIE zostało połączone</h2>
            <p>${exchangeError || 'Aplikacja nie ma skonfigurowanych danych OAuth dla tego dostawcy, więc nie można było zweryfikować tożsamości.'}</p>
            <div style="background: rgba(234,179,8,0.1); border: 1px solid rgba(234,179,8,0.3); border-radius: 8px; padding: 12px; margin-bottom: 16px; text-align: left;">
              <div style="color: #fde047; font-size: 12px; font-weight: bold; margin-bottom: 4px;">📌 Wymagana konfiguracja:</div>
              <div style="color: #cbd5e1; font-size: 11px; line-height: 1.4;">
                Ustaw sekrety <code>${provider.toUpperCase()}_CLIENT_ID</code> i <code>${provider.toUpperCase()}_CLIENT_SECRET</code> w Google Secret Manager i zbinduj je do Cloud Run.<br><br>
                <strong>Redirect URI do wklejenia w panelu deweloperskim ${provider}:</strong>
              </div>
            </div>
            <div class="code-box">${redirectUri}</div>
          `}
          <p style="font-size: 11px; color: #64748b;">To okno można zamknąć.</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: ${verifiedProfile ? "'OAUTH_AUTH_SUCCESS'" : "'OAUTH_AUTH_FAILED'"},
                provider: '${provider}',
                ${verifiedProfile ? `user: ${JSON.stringify(verifiedProfile)}` : `reason: ${JSON.stringify(exchangeError || 'not_configured')}`}
              }, '*');
              ${verifiedProfile ? 'setTimeout(() => { window.close(); }, 1500);' : ''}
            }
          </script>
        </div>
      </body>
    </html>
  `);
  }));

  router.get('/api/social/connections', asyncHandler(async (req, res) => {
    const connections = await store.listSocialConnections(req.userId);
    return res.json({ connections });
  }));

  router.post('/api/social/disconnect', asyncHandler(async (req, res) => {
    const { provider } = req.body;
    if (provider) {
      await store.removeSocialConnection(req.userId, provider);
    }
    const connections = await store.listSocialConnections(req.userId);
    return res.json({ success: true, connections });
  }));

  router.post('/api/social/direct-connect', asyncHandler(async (req, res) => {
    const { provider, username, displayName } = req.body;
    if (!provider || !username) {
      return res.status(400).json({ error: 'Brak dostawcy lub nazwy użytkownika' });
    }

    const account: SocialConnectionRecord = {
      ownerUserId: req.userId,
      provider,
      connected: true,
      username: username.startsWith('@') ? username : `@${username}`,
      displayName: displayName || username,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80`,
      connectedAt: new Date().toISOString()
    };

    await store.upsertSocialConnection(account);
    const connections = await store.listSocialConnections(req.userId);
    return res.json({ success: true, account, connections });
  }));

  return router;
}
