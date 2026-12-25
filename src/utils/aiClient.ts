import { BalancePuzzle, DecodableStory, MissingNumberProblem } from '../data/curriculum';

export type StoryThemeKey = 'forest' | 'space' | 'puppy' | 'ocean';

function sendJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// The AI coach needs a grown-up session. On the first 401, ask a grown-up for
// the family code once, trade it for a session cookie, then retry.
async function signInGrownUp(): Promise<boolean> {
  const code = window.prompt('Grown-up: enter the family code to turn on the AI coach.');
  if (!code || !code.trim()) return false;
  const res = await sendJson('/api/ai/session', { code: code.trim() });
  return res.ok;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let res = await sendJson(url, body);
  if (res.status === 401 && (await signInGrownUp())) {
    res = await sendJson(url, body);
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'Could not reach the AI coach right now. Please try again.');
  }
  return data;
}

export function fetchMathHint(mode: 'missing' | 'balance', equationText: string) {
  return postJson<{ hint: string; strategyTip: string }>('/api/ai/math-hint', {
    mode,
    equationText,
  });
}

export function fetchFreshMissingProblems() {
  return postJson<{ mode: 'missing'; problems: MissingNumberProblem[] }>('/api/ai/math-puzzles', {
    mode: 'missing',
  });
}

export function fetchFreshBalancePuzzles() {
  return postJson<{ mode: 'balance'; puzzles: BalancePuzzle[] }>('/api/ai/math-puzzles', {
    mode: 'balance',
  });
}

export function fetchSentenceFeedback(
  sentence: string,
  starterWord: string,
  passedGrammarCheck: boolean
) {
  return postJson<{ praise: string; stretchIdea: string }>('/api/ai/sentence-feedback', {
    sentence,
    starterWord,
    passedGrammarCheck,
  });
}

export function fetchGeneratedStory(
  theme: StoryThemeKey,
  spellingWords: string[],
  includeIllustration: boolean
) {
  return postJson<{
    story: DecodableStory & { isAiGenerated?: boolean };
    illustrationWarning?: string;
  }>('/api/ai/generate-story', {
    theme,
    spellingWords,
    includeIllustration,
  });
}

export function scanWorksheetImage(imageBase64: string, mimeType: 'image/jpeg' | 'image/png' | 'image/webp') {
  return postJson<{ words: string[] }>('/api/ai/scan-worksheet', {
    imageBase64,
    mimeType,
  });
}

/**
 * Resizes an uploaded worksheet photo cleanly in-browser so iPad/iPhone camera images upload fast.
 */
export function prepareWorksheetPhoto(file: File): Promise<{
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image file.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode this photo. Try a JPEG or PNG image.'));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser could not prepare the photo.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.84);
        const base64 = compressedUrl.split(',')[1] || '';
        resolve({ imageBase64: base64, mimeType: 'image/jpeg' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
