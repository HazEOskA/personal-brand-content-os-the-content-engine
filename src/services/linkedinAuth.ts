export interface LinkedInAuthConfig {
  clientId?: string;
  redirectUri?: string;
  scope?: string;
}

/**
 * Gets the default canonical redirect URI for LinkedIn OAuth.
 */
export function getLinkedInRedirectUri(): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/auth/callback?provider=linkedin`;
  }
  return '/auth/callback?provider=linkedin';
}

/**
 * Fetches the LinkedIn OAuth Authorization URL from the server API,
 * or constructs a direct LinkedIn authorization URL if client ID is configured in client env.
 */
export async function getLinkedInAuthUrl(): Promise<string> {
  try {
    const res = await fetch('/api/auth/linkedin/url');
    if (res.ok) {
      const data = await res.json();
      if (data.url) {
        return data.url;
      }
    }
  } catch (error) {
    console.error('Failed to retrieve LinkedIn OAuth URL from server:', error);
  }

  // Fallback direct LinkedIn OAuth URL construction
  const redirectUri = getLinkedInRedirectUri();
  const state = `linkedin_${Date.now()}`;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  const clientId = env?.VITE_LINKEDIN_CLIENT_ID || 'LINKEDIN_CLIENT_ID_PLACEHOLDER';

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: 'openid profile email w_member_social'
  });

  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

/**
 * Initiates the LinkedIn OAuth authorization flow using direct window-location redirect.
 */
export async function redirectToLinkedInOAuth(): Promise<void> {
  const authUrl = await getLinkedInAuthUrl();
  if (typeof window !== 'undefined') {
    window.location.href = authUrl;
  }
}

/**
 * Opens LinkedIn OAuth in a popup window for seamless flow in SPAs.
 * Opens the popup synchronously (before any await) so it stays tied to the
 * user's click — opening it after awaiting getLinkedInAuthUrl() gets
 * silently blocked by Safari/Chrome popup blockers.
 */
export async function openLinkedInOAuthPopup(): Promise<Window | null> {
  if (typeof window === 'undefined') return null;

  const popup = window.open('about:blank', 'oauth_linkedin', 'width=600,height=750,scrollbars=yes');
  if (!popup) return null;

  try {
    const authUrl = await getLinkedInAuthUrl();
    popup.location.href = authUrl;
    return popup;
  } catch (err) {
    popup.close();
    throw err;
  }
}
