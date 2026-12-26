// Grown-up PIN for the Parent Setup drawer, kept only in this browser.
// The PIN is stored salted and hashed, never as plain digits. This is a
// kid-proof lock for a shared device, not protection against someone who
// can open the browser's developer tools.

const PIN_KEY = 'road_to_4s_parent_pin_v1';
const MAX_TRIES = 5;
const LOCK_MS = 60 * 1000;

interface PinRecord {
  alg: 'sha256' | 'fnv1a';
  salt: string;
  hash: string;
  failedTries: number;
  lockedUntil: number;
}

function readRecord(): PinRecord | null {
  try {
    const raw = window.localStorage.getItem(PIN_KEY);
    if (!raw) return null;
    const rec = JSON.parse(raw) as Partial<PinRecord>;
    if (!rec || typeof rec.salt !== 'string' || typeof rec.hash !== 'string') return null;
    return {
      alg: rec.alg === 'fnv1a' ? 'fnv1a' : 'sha256',
      salt: rec.salt,
      hash: rec.hash,
      failedTries: Number(rec.failedTries) || 0,
      lockedUntil: Number(rec.lockedUntil) || 0,
    };
  } catch {
    return null;
  }
}

function writeRecord(rec: PinRecord): void {
  try {
    window.localStorage.setItem(PIN_KEY, JSON.stringify(rec));
  } catch {
    // Storage full or blocked: the PIN simply won't persist.
  }
}

function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

async function hashPin(pin: string, salt: string, alg: PinRecord['alg']): Promise<string> {
  if (alg === 'sha256') {
    const bytes = new TextEncoder().encode(`${salt}:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return fnv1a(`${salt}:${pin}`);
}

/** crypto.subtle exists only on https or localhost; fall back elsewhere. */
function bestAlg(): PinRecord['alg'] {
  return typeof crypto !== 'undefined' && crypto.subtle ? 'sha256' : 'fnv1a';
}

export function isValidPin(pin: string): boolean {
  return /^[0-9]{4,6}$/.test(pin);
}

export function hasParentPin(): boolean {
  return readRecord() !== null;
}

/** Milliseconds left on a wrong-PIN lockout, or 0. */
export function pinLockRemainingMs(): number {
  const rec = readRecord();
  if (!rec) return 0;
  return Math.max(0, rec.lockedUntil - Date.now());
}

export async function setParentPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('The PIN must be 4 to 6 digits.');
  const alg = bestAlg();
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  writeRecord({ alg, salt, hash: await hashPin(pin, salt, alg), failedTries: 0, lockedUntil: 0 });
}

export type PinCheck = { ok: true } | { ok: false; lockedMs: number; triesLeft: number };

export async function checkParentPin(pin: string): Promise<PinCheck> {
  const rec = readRecord();
  if (!rec) return { ok: false, lockedMs: 0, triesLeft: MAX_TRIES };
  const now = Date.now();
  if (rec.lockedUntil > now) return { ok: false, lockedMs: rec.lockedUntil - now, triesLeft: 0 };

  if ((await hashPin(pin, rec.salt, rec.alg)) === rec.hash) {
    writeRecord({ ...rec, failedTries: 0, lockedUntil: 0 });
    return { ok: true };
  }

  const failedTries = rec.failedTries + 1;
  if (failedTries >= MAX_TRIES) {
    writeRecord({ ...rec, failedTries: 0, lockedUntil: now + LOCK_MS });
    return { ok: false, lockedMs: LOCK_MS, triesLeft: 0 };
  }
  writeRecord({ ...rec, failedTries });
  return { ok: false, lockedMs: 0, triesLeft: MAX_TRIES - failedTries };
}

/**
 * A grown-up math check (two-digit times one-digit) used before a PIN is
 * created or reset, so a 1st grader can't set or change the PIN herself.
 */
export function makeGrownUpQuestion(): { prompt: string; answer: string } {
  const a = 23 + Math.floor(Math.random() * 74); // 23..96
  const b = 6 + Math.floor(Math.random() * 4); // 6..9
  return { prompt: `${a} × ${b} = ?`, answer: String(a * b) };
}
