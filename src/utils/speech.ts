/**
 * Web Speech API helper for clear, kid-friendly 1st-grade Read Aloud.
 */

let currentOnEnd: (() => void) | null = null;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancellation edge cases
  }
  if (currentOnEnd) {
    const cb = currentOnEnd;
    currentOnEnd = null;
    cb();
  }
}

function pickFriendlyVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferredNames = ['Samantha', 'Karen', 'Victoria', 'Google US English', 'Aria', 'Jenny'];
  for (const name of preferredNames) {
    const match = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'));
    if (match) return match;
  }
  return (
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en')) ||
    voices[0]
  );
}

export function speakText(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  if (!isSpeechSupported() || !text.trim()) {
    options?.onEnd?.();
    return;
  }

  stopSpeaking();

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickFriendlyVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US';
    utterance.rate = options?.rate ?? 0.88;
    utterance.pitch = options?.pitch ?? 1.06;

    currentOnEnd = options?.onEnd ?? null;

    utterance.onstart = () => {
      options?.onStart?.();
    };
    utterance.onend = () => {
      if (currentOnEnd === options?.onEnd) {
        currentOnEnd = null;
      }
      options?.onEnd?.();
    };
    utterance.onerror = () => {
      if (currentOnEnd === options?.onEnd) {
        currentOnEnd = null;
      }
      options?.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    options?.onEnd?.();
  }
}

const PHONEME_SPOKEN_MAP: Record<string, string> = {
  // 3-letter blends
  scr: 'skrrr',
  str: 'strrr',
  spl: 'splll',
  spr: 'sprrr',
  // 2-letter blends
  gr: 'grrr',
  sp: 'spuh',
  fr: 'frrr',
  br: 'brrr',
  cr: 'krrr',
  dr: 'drrr',
  tr: 'trrr',
  pl: 'pluh',
  cl: 'kluh',
  bl: 'bluh',
  fl: 'fluh',
  gl: 'gluh',
  sl: 'sluh',
  sk: 'skuh',
  sm: 'smmm',
  sn: 'snnn',
  st: 'stuh',
  sw: 'swuh',
  // Digraphs
  sh: 'shhh',
  ch: 'chuh',
  th: 'thhh',
  wh: 'wuh',
  ck: 'kuh',
  ng: 'ng',
  // Silent-e long vowel helpers
  'a-e': 'ay',
  'i-e': 'eye',
  'o-e': 'oh',
  'u-e': 'you',
  'e-e': 'ee',
  // Single letters (phonetic sound approximations)
  a: 'ah',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh',
  f: 'fff',
  g: 'guh',
  h: 'huh',
  i: 'ih',
  j: 'juh',
  k: 'kuh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  o: 'aw',
  p: 'puh',
  q: 'kwuh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  u: 'uh',
  v: 'vvv',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
};

export function speakPhoneme(tile: string, spokenOverride?: string): void {
  const key = tile.toLowerCase();
  const sound = spokenOverride ?? PHONEME_SPOKEN_MAP[key] ?? tile;
  speakText(sound, { rate: 0.78, pitch: 1.08 });
}
