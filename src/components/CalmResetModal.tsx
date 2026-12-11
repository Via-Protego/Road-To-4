import { useEffect, useState } from 'react';
import { Wind, X, RotateCcw, CheckCircle2 } from 'lucide-react';
import { ReadAloudButton } from './ReadAloudButton';
import { playBreathCue, playSuccessChime } from '../utils/sound';
import { speakText, stopSpeaking } from '../utils/speech';

interface CalmResetModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
}

type BreathPhase = 'in' | 'hold' | 'out' | 'done';

export function CalmResetModal({ open, onClose, onComplete }: CalmResetModalProps) {
  const [elapsed, setElapsed] = useState(0); // 0 to 10 seconds
  const [running, setRunning] = useState(true);

  const getPhase = (sec: number): { phase: BreathPhase; remaining: number; label: string; sub: string } => {
    if (sec < 4) {
      return {
        phase: 'in',
        remaining: 4 - sec,
        label: 'Breathe In Slowly',
        sub: 'Smell a sunny flower through your nose...',
      };
    }
    if (sec < 6) {
      return {
        phase: 'hold',
        remaining: 6 - sec,
        label: 'Hold Gently',
        sub: 'Keep your shoulders soft and relaxed...',
      };
    }
    if (sec < 10) {
      return {
        phase: 'out',
        remaining: 10 - sec,
        label: 'Breathe Out Slowly',
        sub: 'Blow a big floating bubble gently...',
      };
    }
    return {
      phase: 'done',
      remaining: 0,
      label: 'Calm & Ready!',
      sub: 'Pause, take a breath, and try a new strategy.',
    };
  };

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      return;
    }
    setElapsed(0);
    setRunning(true);
    playBreathCue('in');
    speakText('Breathe in slowly for 4 seconds. Pause, take a breath, and try a new strategy.');
  }, [open]);

  useEffect(() => {
    if (!open || !running) return;
    if (elapsed >= 10) {
      setRunning(false);
      playSuccessChime();
      speakText('Great job! You are calm and ready to try a new strategy.');
      onComplete();
      return;
    }

    const timer = window.setTimeout(() => {
      const next = elapsed + 1;
      setElapsed(next);
      if (next === 4) {
        playBreathCue('hold');
      } else if (next === 6) {
        playBreathCue('out');
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [open, running, elapsed, onComplete]);

  if (!open) return null;

  const { phase, remaining, label, sub } = getPhase(elapsed);

  const bubbleScale =
    phase === 'in'
      ? 0.72 + ((elapsed + 1) / 4) * 0.42
      : phase === 'hold'
        ? 1.14
        : phase === 'out'
          ? 1.14 - ((elapsed - 5) / 4) * 0.42
          : 0.96;

  const handleRestart = () => {
    setElapsed(0);
    setRunning(true);
    playBreathCue('in');
    speakText('Let us do one more calm breath. Breathe in slowly.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calm-reset-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white border border-teal-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-teal-50 border-b border-teal-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Wind className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="calm-reset-title" className="text-xl font-bold text-slate-900">
                10-Second Calm Reset
              </h2>
              <p className="text-sm text-teal-800">4s in · 2s hold · 4s out</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Close Calm Reset"
            className="min-h-[48px] min-w-[48px] rounded-2xl flex items-center justify-center text-slate-600 hover:bg-teal-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          {/* Animated Breathing Bubble */}
          <div className="relative w-56 h-56 flex items-center justify-center my-2">
            <div
              style={{ transform: `scale(${bubbleScale})` }}
              className={`w-44 h-44 rounded-full transition-transform duration-1000 ease-in-out flex flex-col items-center justify-center shadow-lg ${
                phase === 'done'
                  ? 'bg-emerald-500 text-white'
                  : phase === 'hold'
                    ? 'bg-sky-500 text-white'
                    : 'bg-teal-500 text-white'
              }`}
            >
              {phase === 'done' ? (
                <CheckCircle2 className="w-16 h-16" aria-hidden="true" />
              ) : (
                <span className="font-display text-6xl font-extrabold tabular-nums">
                  {remaining}
                </span>
              )}
              <span className="text-sm font-semibold mt-1 tracking-wide">
                {phase === 'in'
                  ? 'Breathe In'
                  : phase === 'hold'
                    ? 'Hold'
                    : phase === 'out'
                      ? 'Breathe Out'
                      : '+1 Calm Star!'}
              </span>
            </div>
          </div>

          <h3 className="text-2xl font-bold text-slate-900 mt-3">{label}</h3>
          <p className="text-base sm:text-lg text-slate-600 mt-1 max-w-sm">{sub}</p>

          {/* Progress Dots for 10 seconds */}
          <div className="flex items-center gap-2 mt-5" aria-label={`Elapsed ${elapsed} of 10 seconds`}>
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 rounded-full transition-all duration-200 ${
                  i < elapsed
                    ? i < 4
                      ? 'w-5 bg-teal-500'
                      : i < 6
                        ? 'w-5 bg-sky-500'
                        : 'w-5 bg-emerald-500'
                    : 'w-2.5 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 w-full flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-base font-semibold text-slate-800 text-left">
              “Pause, take a breath, and try a new strategy.”
            </p>
            <ReadAloudButton
              text="Pause, take a breath, and try a new strategy. You can do tricky things one step at a time!"
              label="Hear Prompt"
              size="sm"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>Breathe Again</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-teal-600 text-white font-semibold hover:bg-teal-700 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>I’m Ready to Try!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
