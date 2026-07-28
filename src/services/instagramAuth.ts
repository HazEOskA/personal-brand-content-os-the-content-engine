export interface InstagramAuthConfig {
  clientId?: string;
  redirectUri?: string;
  scope?: string;
}

/**
  Gets the default canonical redirect URI for Instagram OAuth.
 */
export function getInstagramRedirectUri(): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/auth/callback?provider=instagram`;
  }
  return '/auth/callback?provider=instagram';
}

/**
  Fetches the Instagram OAuth Authorization URL from the server API,
  or constructs a direct Instagram authorization URL if client ID is configured.
 */
export async function getInstagramAuthUrl(): Promise<string> {
  try {
    const res = await fetch('/api/auth/instagram/url');
    if (res.ok) {
      const data = await res.json();
      if (data.url) {
        return data.url;
      }
    }
  } catch (error) {
    console.error('Failed to retrieve Instagram OAuth URL from server:', error);
  }

  // Fallback direct Instagram Graph / Basic Display OAuth URL construction
  const redirectUri = getInstagramRedirectUri();
  const state = `instagram_${Date.now()}`;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  const clientId = env?.VITE_INSTAGRAM_CLIENT_ID || 'INSTAGRAM_CLIENT_ID_PLACEHOLDER';

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'user_profile,user_media',
    response_type: 'code',
    state
  });

  return `https://api.instagram.com/oauth/authorize?${params.toString()}`;
}

/**
  Initiates the Instagram OAuth authorization flow using a direct window-location redirect pattern.
 */
export async function redirectToInstagramOAuth(): Promise<void> {
  const authUrl = await getInstagramAuthUrl();
  if (typeof window !== 'undefined') {
    window.location.href = authUrl;
  }
}
