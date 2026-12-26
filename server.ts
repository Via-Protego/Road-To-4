import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  formatGeminiError,
  generateDecodableStory,
  generateFreshBalancePuzzles,
  generateFreshMissingProblems,
  generateMathHint,
  generateSentenceFeedback,
  scanWorksheetPhoto,
  type StoryThemeKey,
} from './src/server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_THEMES = new Set<StoryThemeKey>(['forest', 'space', 'puppy', 'ocean']);

// Abuse guard for the Gemini-backed /api/ai/* routes: blocks cross-site
// browser calls and caps requests per client IP (in-memory, per process).
const AI_WINDOW_MS = 15 * 60 * 1000;
const AI_MAX_PER_WINDOW = Number(process.env.AI_RATE_LIMIT) || 30;
const aiHits = new Map<string, { count: number; resetAt: number }>();

// Grown-up session for /api/ai/*: a grown-up enters the family code
// (AI_ACCESS_CODE) once; the server sets a signed, HttpOnly session cookie.
// Without AI_ACCESS_CODE configured, the AI routes stay closed.
const AI_ACCESS_CODE = (process.env.AI_ACCESS_CODE ?? '').trim();
const AI_SESSION_COOKIE = 'r4_ai_session';
const AI_SESSION_DAYS = 30;
const AI_SESSION_KEY = crypto.createHash('sha256').update(`road-to-4-ai-session:${AI_ACCESS_CODE}`).digest();

// Wrong family-code lockout. Per client: 5 wrong codes locks that client out
// for 15 minutes. Overall: 20 wrong codes in an hour from anyone closes the
// sign-in for the rest of that hour, which still holds if a client fakes its
// address. Grown-ups who already signed in keep working during a lockout.
const CODE_FAILS_PER_CLIENT = 5;
const CODE_CLIENT_LOCK_MS = 15 * 60 * 1000;
const CODE_FAILS_OVERALL = 20;
const CODE_OVERALL_WINDOW_MS = 60 * 60 * 1000;
const codeFails = new Map<string, { count: number; lockedUntil: number }>();
let overallFails = { count: 0, windowEndsAt: 0 };

function codeLockRemainingMs(clientKey: string, now: number): number {
  const client = codeFails.get(clientKey);
  const clientLeft = client && client.lockedUntil > now ? client.lockedUntil - now : 0;
  const overallLeft =
    overallFails.windowEndsAt > now && overallFails.count >= CODE_FAILS_OVERALL ? overallFails.windowEndsAt - now : 0;
  return Math.max(clientLeft, overallLeft);
}

function recordCodeFailure(clientKey: string, now: number): void {
  if (overallFails.windowEndsAt <= now) overallFails = { count: 0, windowEndsAt: now + CODE_OVERALL_WINDOW_MS };
  overallFails.count += 1;

  if (codeFails.size > 10_000) {
    for (const [key, entry] of codeFails) if (entry.lockedUntil <= now) codeFails.delete(key);
  }
  const entry = codeFails.get(clientKey) ?? { count: 0, lockedUntil: 0 };
  if (entry.lockedUntil <= now && entry.count >= CODE_FAILS_PER_CLIENT) entry.count = 0;
  entry.count += 1;
  if (entry.count >= CODE_FAILS_PER_CLIENT) entry.lockedUntil = now + CODE_CLIENT_LOCK_MS;
  codeFails.set(clientKey, entry);
}

function sameSecret(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function signAiSession(expiresAt: number): string {
  const nonce = crypto.randomBytes(12).toString('hex');
  const body = `${expiresAt}.${nonce}`;
  const sig = crypto.createHmac('sha256', AI_SESSION_KEY).update(body).digest('hex');
  return `${body}.${sig}`;
}

function hasValidAiSession(req: Request): boolean {
  const cookieHeader = req.headers.cookie ?? '';
  const match = cookieHeader.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${AI_SESSION_COOKIE}=`));
  if (!match) return false;
  const parts = decodeURIComponent(match.slice(AI_SESSION_COOKIE.length + 1)).split('.');
  if (parts.length !== 3) return false;
  const [expires, nonce, sig] = parts;
  const expiresAt = Number(expires);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = crypto.createHmac('sha256', AI_SESSION_KEY).update(`${expires}.${nonce}`).digest('hex');
  return sameSecret(sig, expected);
}

function guardAiRoute(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0].trim() || req.headers.host;
  if (origin) {
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      // treated as a mismatch below
    }
    if (!host || originHost !== host) {
      res.status(403).json({ error: 'Cross-site requests are not allowed.' });
      return;
    }
  }

  if (AI_ACCESS_CODE.length < 6) {
    res.status(503).json({ error: 'The AI coach is not set up yet. A grown-up needs to set AI_ACCESS_CODE.' });
    return;
  }

  const now = Date.now();
  if (aiHits.size > 10_000) {
    for (const [key, entry] of aiHits) if (entry.resetAt <= now) aiHits.delete(key);
  }
  const key = req.ip || 'unknown';
  const entry = aiHits.get(key);
  if (!entry || entry.resetAt <= now) {
    aiHits.set(key, { count: 1, resetAt: now + AI_WINDOW_MS });
  } else if (entry.count >= AI_MAX_PER_WINDOW) {
    res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
    res.status(429).json({ error: 'The AI coach needs a short break. Please try again in a few minutes.' });
    return;
  } else {
    entry.count += 1;
  }

  // The sign-in route itself is rate limited above but needs no session.
  if (req.path === '/session') {
    next();
    return;
  }
  if (!hasValidAiSession(req)) {
    res.status(401).json({ error: 'A grown-up needs to enter the family code to use the AI coach.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  app.set('trust proxy', 1);

  // Bounded JSON payload cap (allows resized homework photos up to ~6 MB JSON)
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/ai', guardAiRoute);

  // Grown-up sign-in for the AI coach: exchanges the family code for a session cookie.
  app.post('/api/ai/session', (req, res) => {
    const now = Date.now();
    const clientKey = req.ip || 'unknown';
    const lockedMs = codeLockRemainingMs(clientKey, now);
    if (lockedMs > 0) {
      res.setHeader('Retry-After', String(Math.ceil(lockedMs / 1000)));
      res.status(429).json({ error: 'Too many wrong family codes. Please wait a while and try again.' });
      return;
    }
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!code || code.length > 128 || !sameSecret(code, AI_ACCESS_CODE)) {
      recordCodeFailure(clientKey, now);
      res.status(403).json({ error: 'That family code did not match.' });
      return;
    }
    codeFails.delete(clientKey);
    const maxAgeSec = AI_SESSION_DAYS * 86400;
    const token = signAiSession(Date.now() + maxAgeSec * 1000);
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader(
      'Set-Cookie',
      [
        `${AI_SESSION_COOKIE}=${encodeURIComponent(token)}`,
        'Path=/api/ai',
        'HttpOnly',
        `Max-Age=${maxAgeSec}`,
        isHttps ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax',
      ].join('; '),
    );
    res.json({ ok: true });
  });

  // 1. Gentle Math Strategy Hint Coach
  app.post('/api/ai/math-hint', async (req, res) => {
    try {
      const mode = req.body?.mode === 'balance' ? 'balance' : 'missing';
      const equationText = typeof req.body?.equationText === 'string' ? req.body.equationText.trim() : '';
      if (!equationText || equationText.length > 80) {
        res.status(400).json({ error: 'Please provide a valid math equation.' });
        return;
      }
      const result = await generateMathHint({ mode, equationText });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Fresh Custom Math & Balance Puzzles
  app.post('/api/ai/math-puzzles', async (req, res) => {
    try {
      const mode = req.body?.mode === 'balance' ? 'balance' : 'missing';
      if (mode === 'balance') {
        const puzzles = await generateFreshBalancePuzzles();
        res.json({ mode, puzzles });
      } else {
        const problems = await generateFreshMissingProblems();
        res.json({ mode, problems });
      }
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. AI Sentence Expander Coach
  app.post('/api/ai/sentence-feedback', async (req, res) => {
    try {
      const sentence = typeof req.body?.sentence === 'string' ? req.body.sentence.trim() : '';
      const starterWord = typeof req.body?.starterWord === 'string' ? req.body.starterWord.trim() : '';
      const passedGrammarCheck = Boolean(req.body?.passedGrammarCheck);

      if (!sentence || sentence.length > 240 || !starterWord || starterWord.length > 24) {
        res.status(400).json({ error: 'Please build a sentence first before asking the coach.' });
        return;
      }
      const result = await generateSentenceFeedback({ sentence, starterWord, passedGrammarCheck });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. AI Decodable Story + Custom Illustration Generator
  app.post('/api/ai/generate-story', async (req, res) => {
    try {
      const rawTheme = String(req.body?.theme || 'forest') as StoryThemeKey;
      const theme: StoryThemeKey = ALLOWED_THEMES.has(rawTheme) ? rawTheme : 'forest';
      const rawWords = Array.isArray(req.body?.spellingWords) ? req.body.spellingWords : [];
      const spellingWords = rawWords
        .map((w: unknown) => String(w).trim().toLowerCase().replace(/[^a-z]/g, ''))
        .filter((w: string) => w.length >= 2 && w.length <= 16)
        .slice(0, 12);
      const includeIllustration = req.body?.includeIllustration !== false;

      const result = await generateDecodableStory({
        theme,
        spellingWords,
        includeIllustration,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Parent Worksheet Photo Scanner (Zero-PII Word Extraction)
  app.post('/api/ai/scan-worksheet', async (req, res) => {
    try {
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';

      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Please upload a JPEG, PNG, or WebP photo of your spelling sheet.' });
        return;
      }
      if (!imageBase64 || imageBase64.length > 5_500_000 || !/^[A-Za-z0-9+/=]+$/.test(imageBase64)) {
        res.status(400).json({ error: 'Invalid or oversized image file. Please try a smaller photo.' });
        return;
      }

      const result = await scanWorksheetPhoto({
        imageBase64,
        mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Mount Vite dev middleware or serve static production build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Road to 4s server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
