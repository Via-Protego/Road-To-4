import { useState, useRef, useEffect } from 'react';
import type { ChangeEvent } from 'react';
import {
  X,
  Lock,
  Unlock,
  Mic,
  Square,
  Play,
  Trash2,
  HelpCircle,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Camera,
  Loader2,
} from 'lucide-react';
import {
  DEFAULT_MATH_VIDEO_URL,
  DEFAULT_SPELLING_WORDS,
  INITIAL_SKILLS,
  RubricLevel,
  getSafeYouTubeEmbedUrl,
  parseWordToTiles,
} from '../data/curriculum';
import { AppState } from '../state/useAppStore';
import {
  checkParentPin,
  hasParentPin,
  isValidPin,
  makeGrownUpQuestion,
  pinLockRemainingMs,
  setParentPin,
} from '../utils/parentPin';
import { prepareWorksheetPhoto, scanWorksheetImage } from '../utils/aiClient';

interface ParentSetupDrawerProps {
  open: boolean;
  state: AppState;
  currentStreak: number;
  onClose: () => void;
  onOpenSetupTips: () => void;
  onSaveSpellingWords: (words: string[]) => void;
  onSaveMathVideoUrl: (url: string) => void;
  onSaveParentVoiceTip: (text: string, audioDataUrl?: string | null) => void;
  onSaveSessionSettings: (minutes: 10 | 15, pauseBeforeTap: boolean) => void;
  onSaveAiSettings: (aiFeaturesEnabled: boolean, aiIllustrationsEnabled: boolean) => void;
  onSetSkillLevel: (skillId: string, level: RubricLevel) => void;
  onAdjustStreakDays: (days: number) => void;
  onResetAllProgress: () => void;
}

type GateMode = 'enter' | 'question' | 'create' | 'confirm';

export function ParentSetupDrawer({
  open,
  state,
  currentStreak,
  onClose,
  onOpenSetupTips,
  onSaveSpellingWords,
  onSaveMathVideoUrl,
  onSaveParentVoiceTip,
  onSaveSessionSettings,
  onSaveAiSettings,
  onSetSkillLevel,
  onAdjustStreakDays,
  onResetAllProgress,
}: ParentSetupDrawerProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [gateMode, setGateMode] = useState<GateMode>(() => (hasParentPin() ? 'enter' : 'question'));
  const [question, setQuestion] = useState(makeGrownUpQuestion);
  const [newPin, setNewPin] = useState('');
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  // Editable form drafts
  const [wordsDraft, setWordsDraft] = useState(state.spellingWords.join(', '));
  const [videoDraft, setVideoDraft] = useState(state.mathVideoUrl);
  const [voiceTipDraft, setVoiceTipDraft] = useState(state.parentVoiceTipText);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Worksheet photo scanner state
  const [scanningPhoto, setScanningPhoto] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Optional 30-60s voice recorder state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (open) {
      setWordsDraft(state.spellingWords.join(', '));
      setVideoDraft(state.mathVideoUrl);
      setVoiceTipDraft(state.parentVoiceTipText);
      setSavedNotice(null);
      setScanError(null);
      setConfirmReset(false);
    } else {
      setUnlocked(false);
      setGateMode(hasParentPin() ? 'enter' : 'question');
      setQuestion(makeGrownUpQuestion());
      setNewPin('');
      setGateInput('');
      setGateError(null);
    }
  }, [open, state.spellingWords, state.mathVideoUrl, state.parentVoiceTipText]);

  useEffect(() => {
    if (!isRecording) return;
    if (recordSeconds >= 60) {
      stopVoiceRecording();
      return;
    }
    const timer = window.setTimeout(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearTimeout(timer);
  }, [isRecording, recordSeconds]);

  if (!open) return null;

  const pinExists = hasParentPin();

  const handleUnlockSubmit = async () => {
    const value = gateInput.trim();
    setGateInput('');
    setGateError(null);

    if (gateMode === 'question') {
      if (value === question.answer) {
        setGateMode('create');
      } else {
        setQuestion(makeGrownUpQuestion());
        setGateError('Not quite. Here is a new question.');
      }
      return;
    }

    if (gateMode === 'create') {
      if (!isValidPin(value)) {
        setGateError('Choose a PIN with 4 to 6 digits.');
        return;
      }
      setNewPin(value);
      setGateMode('confirm');
      return;
    }

    if (gateMode === 'confirm') {
      if (value !== newPin) {
        setNewPin('');
        setGateMode('create');
        setGateError('Those PINs did not match. Please choose it again.');
        return;
      }
      try {
        await setParentPin(value);
        setNewPin('');
        setGateMode('enter');
        setUnlocked(true);
      } catch (err) {
        setGateError(err instanceof Error ? err.message : 'Could not save the PIN.');
      }
      return;
    }

    const locked = pinLockRemainingMs();
    if (locked > 0) {
      setGateError(`Too many tries. Wait ${Math.ceil(locked / 1000)} seconds.`);
      return;
    }
    const result = await checkParentPin(value);
    if (result.ok) {
      setUnlocked(true);
    } else if (result.lockedMs > 0) {
      setGateError(`Too many tries. Wait ${Math.ceil(result.lockedMs / 1000)} seconds.`);
    } else {
      setGateError(`That PIN did not match. ${result.triesLeft} ${result.triesLeft === 1 ? 'try' : 'tries'} left.`);
    }
  };

  const gateTitle =
    gateMode === 'question'
      ? question.prompt
      : gateMode === 'create'
        ? 'Choose a grown-up PIN'
        : gateMode === 'confirm'
          ? 'Enter the PIN again'
          : 'Enter your grown-up PIN';

  const gateHelp =
    gateMode === 'question'
      ? pinExists
        ? 'Solve this grown-up math problem to choose a new PIN.'
        : 'Solve this grown-up math problem, then choose a 4 to 6 digit PIN that only grown-ups know.'
      : gateMode === 'create'
        ? 'Pick 4 to 6 digits that your child does not know. It is saved only on this device.'
        : gateMode === 'confirm'
          ? 'Type the same PIN once more to make sure it is right.'
          : 'Enter the PIN to edit weekly spelling words, scan homework photos, toggle AI tools, and adjust rubric levels.';

  const handleSaveWords = () => {
    const parsed = wordsDraft
      .split(/[\n,;\s]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    if (parsed.length > 0) {
      onSaveSpellingWords(parsed);
      setSavedNotice('Weekly spelling words updated!');
    }
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    setSavedNotice(null);
    setScanningPhoto(true);
    try {
      const { imageBase64, mimeType } = await prepareWorksheetPhoto(file);
      const res = await scanWorksheetImage(imageBase64, mimeType);
      if (res.words.length === 0) {
        setScanError('No spelling words were detected in that photo. Try a clearer, well-lit shot of the word list.');
      } else {
        setWordsDraft(res.words.join(', '));
        setSavedNotice(
          `Found ${res.words.length} spelling words! Review them below and tap "Save Weekly Words".`
        );
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Could not scan that photo right now.');
    } finally {
      setScanningPhoto(false);
    }
  };

  const handleSaveVideoAndTip = () => {
    onSaveMathVideoUrl(videoDraft);
    onSaveParentVoiceTip(voiceTipDraft);
    setSavedNotice('Coaching video & tip saved!');
  };

  const startVoiceRecording = async () => {
    setRecordError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setRecordError('Voice recording is not supported in this browser. You can still use the written Coach Tip above!');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            onSaveParentVoiceTip(voiceTipDraft, reader.result);
            setSavedNotice('Parent voice coaching clip saved!');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch {
      setRecordError('Microphone permission was not granted. The written Coach Tip still reads aloud automatically!');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const previewWords = wordsDraft
    .split(/[\n,;\s]+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 6);

  const isVideoValid = videoDraft.trim() === '' || getSafeYouTubeEmbedUrl(videoDraft) !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-setup-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              {unlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="parent-setup-title" className="font-display text-xl font-bold text-slate-900">
                Parent Setup Drawer
              </h2>
              <p className="text-xs text-slate-600">
                {unlocked ? 'Unlocked · Changes save automatically on this device' : 'Grown-up PIN lock'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Parent Setup"
            className="min-h-[48px] min-w-[48px] rounded-2xl flex items-center justify-center text-slate-600 hover:bg-slate-200/70"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!unlocked ? (
            <div className="max-w-sm mx-auto py-8 space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-blue-700">Quick Grown-Up Check</p>
                <h3 className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                  {gateTitle}
                </h3>
                <p className="text-sm text-slate-600">{gateHelp}</p>
              </div>

              <div className="space-y-3">
                <input
                  type={gateMode === 'question' ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="off"
                  value={gateInput}
                  onChange={(e) => {
                    setGateInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
                    setGateError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleUnlockSubmit();
                  }}
                  placeholder={gateMode === 'question' ? 'Enter answer' : 'PIN'}
                  aria-label={gateMode === 'question' ? 'Grown-up math answer' : 'Grown-up PIN'}
                  className="w-full min-h-[54px] rounded-2xl border-2 border-slate-300 px-4 text-center font-display text-2xl font-bold tabular-nums focus:border-blue-600 focus:outline-none"
                />

                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Go'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (key === 'Clear') setGateInput('');
                        else if (key === 'Go') void handleUnlockSubmit();
                        else setGateInput((prev) => (prev.length < 6 ? prev + key : prev));
                      }}
                      className={`min-h-[50px] rounded-2xl font-display font-bold text-lg transition-colors ${
                        key === 'Go'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : key === 'Clear'
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm'
                            : 'bg-slate-50 border border-slate-200 text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>

                {gateError && <p className="text-sm font-semibold text-rose-600">{gateError}</p>}

                {gateMode === 'enter' && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuestion(makeGrownUpQuestion());
                      setGateMode('question');
                      setGateInput('');
                      setGateError(null);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline pt-1"
                  >
                    Forgot the PIN?
                  </button>
                )}
                {gateMode === 'question' && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuestion(makeGrownUpQuestion());
                      setGateInput('');
                      setGateError(null);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline pt-1"
                  >
                    Try a different question
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {savedNotice && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-emerald-950 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{savedNotice}</span>
                </div>
              )}

              {/* Reopen Setup Tips */}
              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-blue-50/70 border border-blue-200">
                <div>
                  <p className="font-display font-bold text-slate-900 text-base">App & Homework Setup Tips</p>
                  <p className="text-xs text-slate-600">iPad, iPhone & Android Home Screen install guide</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSetupTips();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Open Tips</span>
                </button>
              </div>

              {/* AI Safety & Master Toggle Controls */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    AI Learning Coach Controls
                  </h3>
                </div>
                <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">Enable AI Learning Features</p>
                    <p className="text-xs text-slate-600">
                      Turn on/off AI Math Coach, fresh puzzles, AI Sentence Coach, Story Maker, and Photo Scan (strict 1st-grade guardrails).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.aiFeaturesEnabled}
                    onChange={(e) => onSaveAiSettings(e.target.checked, state.aiIllustrationsEnabled)}
                    className="w-5 h-5 rounded border-slate-300 text-blue-600 shrink-0"
                  />
                </label>
                <p className="text-xs text-slate-600">
                  <strong>Privacy:</strong> when AI features are on, your child's sentences, math questions, spelling words and any worksheet photo you scan are sent to Google Gemini to get a response. A worksheet photo may show your child's name, so crop or cover it before scanning.
                </p>

                {state.aiFeaturesEnabled && (
                  <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <div>
                      <p className="font-semibold text-sm text-slate-900">Custom AI Story Illustrations</p>
                      <p className="text-xs text-slate-600">
                        Paint a brand-new 4:3 picture-book illustration for every AI-generated story (uses billing-enabled API key).
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.aiIllustrationsEnabled}
                      onChange={(e) => onSaveAiSettings(state.aiFeaturesEnabled, e.target.checked)}
                      className="w-5 h-5 rounded border-slate-300 text-blue-600 shrink-0"
                    />
                  </label>
                )}
              </div>

              {/* 1. Weekly Spelling Words + Homework Photo Scanner */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Weekly Spelling Words & Blends
                  </h3>
                  <button
                    type="button"
                    onClick={() => setWordsDraft(DEFAULT_SPELLING_WORDS.join(', '))}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Restore Defaults
                  </button>
                </div>
                <p className="text-sm text-slate-600">
                  Paste words below—or snap/upload a photo of a paper spelling sheet to pull words in automatically (student names & headers are ignored).
                </p>

                {state.aiFeaturesEnabled && (
                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={handlePhotoSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={scanningPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      {scanningPhoto ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Reading Spelling Sheet Photo...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4" />
                          <span>Scan Homework Photo to Word List</span>
                        </>
                      )}
                    </button>
                    {scanError && (
                      <p className="text-xs font-semibold text-rose-600">{scanError}</p>
                    )}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={wordsDraft}
                  onChange={(e) => setWordsDraft(e.target.value)}
                  className="w-full rounded-2xl border border-slate-300 p-3.5 text-base focus:border-blue-600 focus:outline-none"
                  placeholder="grin, spin, frog, split, strap, scrub..."
                />
                {previewWords.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                    {previewWords.map((w, i) => {
                      const p = parseWordToTiles(w);
                      return (
                        <span key={`${w}-${i}`} className="bg-slate-100 rounded-lg px-2.5 py-1 font-semibold">
                          {p.tiles.map((t) => t.display).join(' · ')}
                        </span>
                      );
                    })}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSaveWords}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800"
                >
                  Save Weekly Words
                </button>
              </div>

              {/* 2. YouTube Coaching Video & 30-60s Parent Voice Clip */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Math Video & 30–60s Coach Voice
                  </h3>
                  <button
                    type="button"
                    onClick={() => setVideoDraft(DEFAULT_MATH_VIDEO_URL)}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Default Video
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="text-sm font-semibold text-slate-700">Embedded YouTube Video Link</span>
                  <input
                    type="url"
                    value={videoDraft}
                    onChange={(e) => setVideoDraft(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full min-h-[48px] rounded-2xl border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
                {!isVideoValid && (
                  <p className="text-xs font-semibold text-rose-600">
                    Please enter a valid YouTube link (youtube.com/watch?v=... or youtu.be/...).
                  </p>
                )}

                <label className="block space-y-1">
                  <span className="text-sm font-semibold text-slate-700">Coach Tip (Read Aloud in Math)</span>
                  <textarea
                    rows={2}
                    value={voiceTipDraft}
                    onChange={(e) => setVoiceTipDraft(e.target.value)}
                    className="w-full rounded-2xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Parent Voice Clip (up to 60s)</p>
                      <p className="text-xs text-slate-600">
                        Record an encouraging 30–60s coaching reminder she can play on the Math screen.
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        The clip is saved only in this browser, without encryption, so anyone using this device can play it. Tap Remove to delete it.
                      </p>
                    </div>
                    {isRecording && (
                      <span className="text-sm font-bold text-rose-600 tabular-nums">{recordSeconds}s / 60s</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startVoiceRecording}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 inline-flex items-center gap-2"
                      >
                        <Mic className="w-4 h-4" />
                        <span>Record Voice Clip</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopVoiceRecording}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 inline-flex items-center gap-2"
                      >
                        <Square className="w-4 h-4 fill-current" />
                        <span>Stop & Save Clip</span>
                      </button>
                    )}

                    {state.parentVoiceAudioDataUrl && !isRecording && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const audio = new Audio(state.parentVoiceAudioDataUrl!);
                            audio.play().catch(() => {});
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-sm inline-flex items-center gap-1.5"
                        >
                          <Play className="w-4 h-4" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveParentVoiceTip(voiceTipDraft, null)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 font-semibold text-sm inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Remove</span>
                        </button>
                      </>
                    )}
                  </div>
                  {recordError && <p className="text-xs text-rose-600 font-medium">{recordError}</p>}
                </div>

                <button
                  type="button"
                  disabled={!isVideoValid}
                  onClick={handleSaveVideoAndTip}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  Save Video & Coach Tip
                </button>
              </div>

              {/* 3. Daily Session Length & Pause Prompt */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Daily Session Rhythm
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {([10, 15] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onSaveSessionSettings(mins, state.pauseBeforeTapEnabled)}
                      className={`min-h-[48px] rounded-2xl border-2 font-display font-bold text-base ${
                        state.sessionMinutes === mins
                          ? 'bg-blue-600 border-blue-700 text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {mins}-Minute Session
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">“Pause & Try Before You Tap” Prompt</p>
                    <p className="text-xs text-slate-600">Adds a gentle 3-second thinking pause on Math questions</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.pauseBeforeTapEnabled}
                    onChange={(e) => onSaveSessionSettings(state.sessionMinutes, e.target.checked)}
                    className="w-5 h-5 rounded border-slate-300 text-blue-600"
                  />
                </label>
              </div>

              {/* 4. Rubric Skill Level Adjuster */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Adjust Skill Rubric Levels (2 → 3 → 4)
                </h3>
                <div className="space-y-2.5">
                  {INITIAL_SKILLS.map((skill) => {
                    const current = state.skillLevels[skill.id] ?? skill.defaultLevel;
                    return (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200"
                      >
                        <span className="text-sm font-semibold text-slate-900">{skill.title}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {([2, 3, 4] as RubricLevel[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => onSetSkillLevel(skill.id, lvl)}
                              className={`min-h-[40px] min-w-[40px] rounded-xl font-display font-bold text-sm transition-colors ${
                                current === lvl
                                  ? lvl === 4
                                    ? 'bg-amber-400 text-slate-950'
                                    : lvl === 3
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-sky-600 text-white'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. Streak Adjustment & Reset */}
              <div className="space-y-4 pt-4 border-t border-slate-200 pb-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Honor Offline Streak Days
                    </h3>
                    <p className="text-xs text-slate-600">Current streak: {currentStreak} consecutive days</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAdjustStreakDays(Math.max(0, currentStreak - 1))}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 text-slate-900 font-bold text-lg hover:bg-slate-200"
                    >
                      −
                    </button>
                    <span className="font-display font-bold text-lg tabular-nums w-8 text-center">
                      {currentStreak}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustStreakDays(currentStreak + 1)}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 text-slate-900 font-bold text-lg hover:bg-slate-200"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  {confirmReset ? (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                      <p className="text-sm font-semibold text-rose-950">
                        Reset stars, habits, stickers, and rubric progress back to starter defaults?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetAllProgress();
                            setConfirmReset(false);
                            setSavedNotice('Progress reset to defaults.');
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700"
                        >
                          Yes, Reset All
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-rose-200 text-rose-700 font-semibold text-sm hover:bg-rose-50 inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset All Progress</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
