import { useState, useEffect } from 'react';
import { Volume2, Square } from 'lucide-react';
import { speakText, stopSpeaking, isSpeechSupported } from '../utils/speech';

interface ReadAloudButtonProps {
  text: string;
  label?: string;
  size?: 'md' | 'sm';
  variant?: 'soft' | 'solid';
  className?: string;
}

export function ReadAloudButton({
  text,
  label = 'Read Aloud',
  size = 'md',
  variant = 'soft',
  className = '',
}: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const supported = isSpeechSupported();

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  if (!supported) return null;

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(text, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const baseStyles =
    variant === 'solid'
      ? speaking
        ? 'bg-amber-500 text-slate-950 border border-amber-600'
        : 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-700'
      : speaking
        ? 'bg-amber-100 text-amber-950 border border-amber-300'
        : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200';

  const sizeStyles =
    size === 'sm'
      ? 'min-h-[48px] min-w-[48px] px-3.5 py-2 text-sm gap-2'
      : 'min-h-[48px] min-w-[48px] px-4 py-2.5 text-sm sm:text-base gap-2';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Stop reading aloud' : label}
      aria-pressed={speaking}
      className={`inline-flex items-center justify-center rounded-2xl font-semibold transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${baseStyles} ${sizeStyles} ${className}`}
    >
      {speaking ? (
        <>
          <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
          <span>Stop</span>
        </>
      ) : (
        <>
          <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
