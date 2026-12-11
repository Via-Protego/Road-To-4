/**
 * Subtle synthesized Web Audio feedback chimes for touch-first interactions.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(freq: number, duration: number, startOffset = 0, gainVal = 0.08, type: OscillatorType = 'sine') {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime + startOffset;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

export function playTapSound() {
  playTone(520, 0.08, 0, 0.05, 'triangle');
}

export function playSuccessChime() {
  playTone(523.25, 0.16, 0, 0.08, 'sine'); // C5
  playTone(659.25, 0.18, 0.09, 0.08, 'sine'); // E5
  playTone(783.99, 0.28, 0.18, 0.09, 'sine'); // G5
}

export function playMilestoneFanfare() {
  playTone(523.25, 0.15, 0, 0.08, 'triangle');
  playTone(659.25, 0.15, 0.1, 0.08, 'triangle');
  playTone(783.99, 0.16, 0.2, 0.08, 'triangle');
  playTone(1046.5, 0.38, 0.3, 0.1, 'triangle');
}

export function playGentleTryAgain() {
  playTone(349.23, 0.15, 0, 0.05, 'sine');
  playTone(311.13, 0.2, 0.12, 0.05, 'sine');
}

export function playBreathCue(phase: 'in' | 'hold' | 'out') {
  if (phase === 'in') playTone(392, 0.35, 0, 0.05, 'sine');
  else if (phase === 'hold') playTone(440, 0.25, 0, 0.04, 'sine');
  else playTone(329.63, 0.4, 0, 0.05, 'sine');
}
