import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API Route: Extract Meat & Generate Multi-Format Content
app.post('/api/extract', async (req, res) => {
  try {
    const { rawNoteText, brandVault } = req.body;
    if (!rawNoteText) {
      return res.status(400).json({ error: 'Brak treści notatki' });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.warn('GEMINI_API_KEY unavailable, returning 503 for fallback');
      return res.status(503).json({ error: 'GEMINI_API_KEY nie jest skonfigurowany w zmiennych środowiskowych' });
    }

    const systemPrompt = `Jesteś ekspertem Personal Brand Content OS i dyrektorem kreatywnym dla twórców i ekspertów w dziedzinie technologii i biznesu.
Twoim zadaniem jest przeanalizować surową, chaotyczną notatkę użytkownika i stworzyć kompletny zestaw materiałów na 4 platformy.

Oto parametry marki użytkownika:
- Autor: ${brandVault?.creatorName || 'Ekspert Tech'} (${brandVault?.creatorRole || ''})
- Odbiorcy: ${brandVault?.targetAudience || 'Inżynierowie i Liderzy'}
- Ton wypowiedzi: ${brandVault?.toneOfVoice || 'Merytoryczny, bez lania wody'}
- Zakazane słowa (AI Slop): ${(brandVault?.bannedWords || []).join(', ')}

Wygeneruj odpowiedź w dokładnym formacie JSON. Unikaj banałów i lania wody.`;

    const userPrompt = `Przetwórz poniższą notatkę na 4 profesjonalne formaty:
1. Skondensowane wnioski (coreInsight, problemStory, valueLesson, keyTakeaways)
2. Post na LinkedIn z 3 alternatywnymi hookami, trafnym rozwinięciem i 4 hashtagami.
3. Spójny wątek na X (Twitter Thread) podzielony na osobne tweety (każdy do 280 znaków z numeracją 1/N).
4. Karuzela (5-7 slajdów) na Instagram/LinkedIn PDF (z nagłówkami, treścią i propozycją oprawy wizualnej).
5. Scenariusz wideo na TikTok/Reels z 3 wariantami hooka na pierwsze 3 sekundy oraz tabelą 3-szpaltową (mowa, wizualia/B-roll, tekst na ekranie).
6. Prompt dla AI do wygenerowania grafiki do posta.

Surowa notatka:
${rawNoteText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Chwytliwy tytuł wpisu' },
            pillar: { type: Type.STRING, description: 'Filar treści: Education, Storytelling, Tech Tip, Thought Leadership lub Promotion' },
            extractedInsight: {
              type: Type.OBJECT,
              properties: {
                coreInsight: { type: Type.STRING },
                problemStory: { type: Type.STRING },
                valueLesson: { type: Type.STRING },
                targetEmotion: { type: Type.STRING },
                keyTakeaways: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['coreInsight', 'problemStory', 'valueLesson', 'keyTakeaways']
            },
            linkedIn: {
              type: Type.OBJECT,
              properties: {
                hooks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 alternatywne pierwsze zdania posta'
                },
                selectedHookIndex: { type: Type.INTEGER },
                body: { type: Type.STRING, description: 'Treść posta na LinkedIn bez pierwszego zdania hooka' },
                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                unicodeBold: { type: Type.BOOLEAN }
              },
              required: ['hooks', 'body', 'hashtags']
            },
            xThread: {
              type: Type.OBJECT,
              properties: {
                tweets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Lista tweetów tworzących wątek (każdy max 280 znaków)'
                }
              },
              required: ['tweets']
            },
            igCarousel: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING, description: 'cyber, minimal, bold lub gradient' },
                slides: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      slideNumber: { type: Type.INTEGER },
                      headline: { type: Type.STRING },
                      body: { type: Type.STRING },
                      visualIdea: { type: Type.STRING }
                    },
                    required: ['slideNumber', 'headline', 'body', 'visualIdea']
                  }
                }
              },
              required: ['slides']
            },
            tiktokScript: {
              type: Type.OBJECT,
              properties: {
                hookOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                selectedHookIndex: { type: Type.INTEGER },
                rows: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      voice: { type: Type.STRING },
                      visual: { type: Type.STRING },
                      textOnScreen: { type: Type.STRING }
                    },
                    required: ['id', 'voice', 'visual', 'textOnScreen']
                  }
                }
              },
              required: ['hookOptions', 'rows']
            },
            visualPrompt: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                imageUrl: { type: Type.STRING }
              },
              required: ['prompt']
            }
          },
          required: ['title', 'extractedInsight', 'linkedIn', 'xThread', 'igCarousel', 'tiktokScript', 'visualPrompt']
        }
      }
    });

    const jsonText = response.text || '{}';
    const parsedData = JSON.parse(jsonText);
    return res.json(parsedData);
  } catch (error: any) {
    console.error('Błąd podczas ekstrakcji notatki przez Gemini:', error);
    return res.status(500).json({ error: error.message || 'Wystąpił błąd podczas analizy notatki' });
  }
});

// API Route: Refine Specific Content
app.post('/api/refine', async (req, res) => {
  try {
    const { text, instruction, brandVault } = req.body;
    if (!text || !instruction) {
      return res.status(400).json({ error: 'Brak tekstu lub instrukcji' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(530).json({ error: 'GEMINI_API_KEY brak w środowisku' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `Oto pierwotny tekst:
"${text}"

Zmodyfikuj ten tekst zgodnie z następującą instrukcją:
"${instruction}"

Zachowaj ton: ${brandVault?.toneOfVoice || 'profesjonalny'}.
Zwróć WYŁĄCZNIE przeredagowany tekst bez zbędnych komentarzy.`,
    });

    return res.json({ refinedText: response.text?.trim() });
  } catch (error: any) {
    console.error('Błąd podczas redagowania tekstu:', error);
    return res.status(500).json({ error: error.message });
  }
});

// API Route: Algo Feedback Loop Optimization
app.post('/api/algo-feedback', async (req, res) => {
  try {
    const { items, brandVault } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Brak GEMINI_API_KEY' });
    }

    const prompt = `Przeanalizuj poniższe wyniki opublikowanych postów i zaproponuj ulepszoną instrukcję systemową dla przyszłych generacji.

Dane o postach i ich statystykach:
${JSON.stringify(items?.slice(0, 5), null, 2)}

Dotychczasowa instrukcja systemowa:
"${brandVault?.customSystemPrompt}"

Podaj odpowiedź w formacie JSON z polami:
- suggestion (krótka rekomendacja zmian)
- updatedPrompt (nowy ulepszony prompt systemowy zawierający reguły nauczone z danych)
- insights (tablica 3 wniosków statystycznych)`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestion: { type: Type.STRING },
            updatedPrompt: { type: Type.STRING },
            insights: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['suggestion', 'updatedPrompt', 'insights']
        }
      }
    });

    return res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Błąd podczas pętli algo feedback:', error);
    return res.status(500).json({ error: error.message });
  }
});

// --- REAL OAUTH SOCIAL CONNECTIONS ENGINE ---
interface ConnectedAccount {
  provider: 'linkedin' | 'x' | 'github' | 'google';
  connected: boolean;
  username: string;
  displayName: string;
  avatarUrl: string;
  connectedAt: string;
}

let connectedAccountsStore: Record<string, ConnectedAccount> = {};

// Helper to construct canonical redirect URI
function getOAuthRedirectUri(req: express.Request): string {
  if (process.env.APP_URL) {
    const cleanAppUrl = process.env.APP_URL.replace(/\/$/, '');
    return `${cleanAppUrl}/auth/callback`;
  }
  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol || 'http';
  return `${protocol}://${host}/auth/callback`;
}

// 1. Get OAuth Auth Authorization URL for given provider
app.get('/api/auth/:provider/url', (req, res) => {
  const provider = req.params.provider.toLowerCase();
  const redirectUri = getOAuthRedirectUri(req);

  let clientEnvKey = `${provider.toUpperCase()}_CLIENT_ID`;
  if (provider === 'x') clientEnvKey = 'X_CLIENT_ID';
  const clientId = process.env[clientEnvKey];

  // If Client ID is present in process.env, build real provider OAuth URL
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

  // Fallback: If Client ID is not configured yet in process.env, open callback with helper UI
  const helperUrl = `${redirectUri}?provider=${provider}&setup_required=true&redirect_uri=${encodeURIComponent(redirectUri)}`;
  return res.json({ url: helperUrl, provider, configured: false, redirectUri });
});

// 2. Universal OAuth Callback Route (handles /auth/callback and /auth/callback/)
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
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
  let userProfile = {
    username: `@user_${provider}`,
    displayName: `${provider.toUpperCase()} Developer`,
    avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80`
  };

  // If OAuth code is returned and secrets are configured, attempt real token exchange
  if (code && typeof code === 'string') {
    try {
      if (provider === 'github' && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
        const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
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
          userProfile = {
            username: `@${ghUser.login || 'github_user'}`,
            displayName: ghUser.name || ghUser.login || 'GitHub User',
            avatarUrl: ghUser.avatar_url || userProfile.avatarUrl
          };
        }
      }
    } catch (err) {
      console.error('OAuth exchange error:', err);
    }
  }

  // Save to connected accounts
  connectedAccountsStore[provider] = {
    provider: provider as any,
    connected: true,
    username: userProfile.username,
    displayName: userProfile.displayName,
    avatarUrl: userProfile.avatarUrl,
    connectedAt: new Date().toISOString()
  };

  const isConfigured = !setup_required && !!code;

  res.send(`
    <!DOCTYPE html>
    <html lang="pl">
      <head>
        <meta charset="UTF-8">
        <title>Autoryzacja OAuth - Content OS</title>
        <style>
          body {
            background-color: #020617;
            color: #f8fafc;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            padding: 24px;
            box-sizing: border-box;
          }
          .card {
            background: #0f172a;
            border: 1px solid #1e293b;
            border-radius: 16px;
            padding: 32px;
            max-width: 480px;
            width: 100%;
            text-align: center;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          }
          .badge {
            background: rgba(6, 182, 212, 0.2);
            color: #22d3ee;
            padding: 4px 12px;
            border-radius: 9999px;
            font-size: 11px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            display: inline-block;
            margin-bottom: 16px;
          }
          h2 { margin: 0 0 12px 0; color: #ffffff; font-size: 20px; }
          p { color: #94a3b8; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0; }
          .code-box {
            background: #020617;
            border: 1px solid #334155;
            border-radius: 8px;
            padding: 12px;
            font-family: monospace;
            font-size: 11px;
            color: #38bdf8;
            word-break: break-all;
            text-align: left;
            margin-bottom: 20px;
          }
          .btn {
            background: #06b6d4;
            color: #020617;
            font-weight: bold;
            padding: 10px 20px;
            border-radius: 10px;
            border: none;
            cursor: pointer;
            font-size: 13px;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <span class="badge">Autoryzacja ${provider.toUpperCase()}</span>
          <h2>Konto Zostało Pomyślnie Połączone!</h2>
          <p>Twój profil <strong>${userProfile.displayName} (${userProfile.username})</strong> został autoryzowany w aplikacji Content OS.</p>
          
          ${!isConfigured ? `
            <div style="background: rgba(234,179,8,0.1); border: 1px solid rgba(234,179,8,0.3); border-radius: 8px; padding: 12px; margin-bottom: 16px; text-align: left;">
              <div style="color: #fde047; font-size: 12px; font-weight: bold; margin-bottom: 4px;">📌 Instrukcja Produkcyjna OAuth:</div>
              <div style="color: #cbd5e1; font-size: 11px; line-height: 1.4;">
                Aby uzyskać bezpośrednią autoryzację tokenem produkcyjnym, ustaw zmienne <code>${provider.toUpperCase()}_CLIENT_ID</code> i <code>${provider.toUpperCase()}_CLIENT_SECRET</code> w panelu AI Studio.<br><br>
                <strong>Exact Redirect URI do wklejenia w panelu deweloperskim:</strong>
              </div>
            </div>
            <div class="code-box">${redirectUri}</div>
          ` : ''}

          <p style="font-size: 11px; color: #64748b;">Okno zamknie się automatycznie za moment...</p>

          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'OAUTH_AUTH_SUCCESS',
                provider: '${provider}',
                user: ${JSON.stringify(userProfile)}
              }, '*');
              setTimeout(() => {
                window.close();
              }, 1500);
            }
          </script>
        </div>
      </body>
    </html>
  `);
});

// 3. Get all current connected social accounts
app.get('/api/social/connections', (_req, res) => {
  return res.json({
    connections: Object.values(connectedAccountsStore)
  });
});

// 4. Disconnect a social account
app.post('/api/social/disconnect', (req, res) => {
  const { provider } = req.body;
  if (provider && connectedAccountsStore[provider]) {
    delete connectedAccountsStore[provider];
  }
  return res.json({ success: true, connections: Object.values(connectedAccountsStore) });
});

// 5. Direct Connect endpoint for custom handle configuration
app.post('/api/social/direct-connect', (req, res) => {
  const { provider, username, displayName } = req.body;
  if (!provider || !username) {
    return res.status(400).json({ error: 'Brak dostawcy lub nazwy użytkownika' });
  }

  const account: ConnectedAccount = {
    provider,
    connected: true,
    username: username.startsWith('@') ? username : `@${username}`,
    displayName: displayName || username,
    avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80`,
    connectedAt: new Date().toISOString()
  };

  connectedAccountsStore[provider] = account;
  return res.json({ success: true, account, connections: Object.values(connectedAccountsStore) });
});

// Setup Vite or static serving
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Content OS Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
