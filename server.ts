import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { sessionMiddleware } from './server/session';
import { getCredentialStore } from './server/credentialStore';
import { resolveProviderCredential } from './server/providerResolver';
import { createSocialRoutes } from './server/socialRoutes';
import { createAccountsRoutes } from './server/accountsRoutes';
import type { ValidationStatus } from './server/credentialTypes';

dotenv.config();

// Not import.meta.url/__dirname: esbuild's CJS bundle (dist/server.cjs, see
// Dockerfile) evaluates import.meta as an empty object, so
// fileURLToPath(import.meta.url) throws at boot in production. The Docker
// image runs `node dist/server.cjs` from WORKDIR /app with the built
// frontend at /app/dist, so process.cwd() + 'dist' is the correct, and only
// correct, path in both the source layout and the built image.
const staticDir = path.join(process.cwd(), 'dist');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(sessionMiddleware);

const PORT = Number(process.env.PORT) || 3000;
const credentialStore = getCredentialStore();

if (!process.env.CREDENTIAL_ENCRYPTION_KEY) {
  if (process.env.NODE_ENV === 'production') {
    console.error(
      '[server] CREDENTIAL_ENCRYPTION_KEY is not set. BYOK key storage will fail on every request until it is configured (see docs/CLOUD_RUN_DEPLOYMENT.md).'
    );
  } else {
    // Local dev convenience only: generates a key that dies with this
    // process, so any BYOK key you add during this run becomes
    // undecryptable after a restart. Never do this in production.
    process.env.CREDENTIAL_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');
    console.warn(
      '[server] CREDENTIAL_ENCRYPTION_KEY was not set — generated an ephemeral dev-only key. BYOK keys saved this run will not survive a restart. Set CREDENTIAL_ENCRYPTION_KEY yourself for a stable local key.'
    );
  }
}

app.use(createAccountsRoutes(credentialStore));
app.use(createSocialRoutes(credentialStore));

/** Maps a resolver/validation status to an HTTP status + typed error body. Never a fake 200. */
function credentialErrorResponse(status: ValidationStatus): { httpStatus: number; error: string } {
  switch (status) {
    case 'NOT_CONFIGURED':
      return { httpStatus: 503, error: 'PROVIDER_NOT_CONFIGURED' };
    case 'INVALID_KEY':
      return { httpStatus: 401, error: 'INVALID_KEY' };
    case 'RATE_LIMITED':
      return { httpStatus: 429, error: 'RATE_LIMITED' };
    case 'PROVIDER_UNAVAILABLE':
      return { httpStatus: 502, error: 'PROVIDER_UNAVAILABLE' };
    default:
      return { httpStatus: 500, error: 'VALIDATION_UNKNOWN' };
  }
}

// API Route: Extract Meat & Generate Multi-Format Content
app.post('/api/extract', async (req, res) => {
  try {
    const { rawNoteText, brandVault } = req.body;
    if (!rawNoteText) {
      return res.status(400).json({ error: 'Brak treści notatki' });
    }

    const credential = await resolveProviderCredential(credentialStore, req.userId, 'gemini');
    if (!credential.apiKey) {
      const { httpStatus, error } = credentialErrorResponse(credential.status);
      return res.status(httpStatus).json({ error, source: credential.source });
    }

    const ai = new GoogleGenAI({
      apiKey: credential.apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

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
    console.error('Błąd podczas ekstrakcji notatki przez Gemini:', error?.message || 'unknown error');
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

    const credential = await resolveProviderCredential(credentialStore, req.userId, 'gemini');
    if (!credential.apiKey) {
      const { httpStatus, error } = credentialErrorResponse(credential.status);
      return res.status(httpStatus).json({ error, source: credential.source });
    }

    const ai = new GoogleGenAI({
      apiKey: credential.apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `Oto pierwotny tekst:
"${text}"

Zmodyfikuj ten tekst zgodnie z następującą instrukcją:
"${instruction}"

Zachowaj ton: ${brandVault?.toneOfVoice || 'profesjonalny'}.
Zwróć WYŁĄCZNIE przeredagowany tekst bez zbędnych komentarzy.`
    });

    return res.json({ refinedText: response.text?.trim() });
  } catch (error: any) {
    console.error('Błąd podczas redagowania tekstu:', error?.message || 'unknown error');
    return res.status(500).json({ error: error.message });
  }
});

// API Route: Algo Feedback Loop Optimization
app.post('/api/algo-feedback', async (req, res) => {
  try {
    const { items, brandVault } = req.body;

    const credential = await resolveProviderCredential(credentialStore, req.userId, 'gemini');
    if (!credential.apiKey) {
      const { httpStatus, error } = credentialErrorResponse(credential.status);
      return res.status(httpStatus).json({ error, source: credential.source });
    }

    const ai = new GoogleGenAI({
      apiKey: credential.apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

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
    console.error('Błąd podczas pętli algo feedback:', error?.message || 'unknown error');
    return res.status(500).json({ error: error.message });
  }
});

// Setup Vite or static serving
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  // Last-resort safety net: must be registered after every route/middleware
  // above. Any error forwarded via next(err) — including from asyncHandler —
  // lands here as a normal 500 response instead of crashing the process and
  // taking every other in-flight request down with it.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server] Unhandled request error:', err instanceof Error ? err.stack ?? err.message : err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'INTERNAL_ERROR' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Content OS Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
