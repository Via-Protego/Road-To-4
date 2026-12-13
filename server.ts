import 'dotenv/config';
import express from 'express';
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
  StoryThemeKey,
} from './src/server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_THEMES = new Set<StoryThemeKey>(['forest', 'space', 'puppy', 'ocean']);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  // Bounded JSON payload cap (allows resized homework photos up to ~6 MB JSON)
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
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
