import { useState, useMemo } from 'react';
import {
  Volume2,
  Sparkles,
  BookOpen,
  PenTool,
  Layers,
  CheckCircle2,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Loader2,
  Wand2,
  Trees,
  Rocket,
  Dog,
  Waves,
} from 'lucide-react';
import {
  DECODABLE_STORIES,
  DecodableStory,
  SENTENCE_CHALLENGES,
  SentenceChip,
  parseWordToTiles,
} from '../data/curriculum';
import { ReadAloudButton } from './ReadAloudButton';
import { playGentleTryAgain, playMilestoneFanfare, playSuccessChime, playTapSound } from '../utils/sound';
import { speakPhoneme, speakText } from '../utils/speech';
import {
  fetchGeneratedStory,
  fetchSentenceFeedback,
  StoryThemeKey,
} from '../utils/aiClient';

interface ReadingMissionProps {
  initialActivity?: string;
  spellingWords: string[];
  aiFeaturesEnabled: boolean;
  aiIllustrationsEnabled: boolean;
  customStories: Array<DecodableStory & { isAiGenerated?: boolean }>;
  onAddCustomStory: (story: DecodableStory & { isAiGenerated?: boolean }) => void;
  onCompleteTask: (kind: 'blends' | 'sentences' | 'stories') => void;
  onCelebrate: () => void;
}

const STORY_THEMES: { key: StoryThemeKey; label: string; icon: typeof Trees; colorClass: string }[] = [
  { key: 'forest', label: 'Sunny Forest', icon: Trees, colorClass: 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:bg-emerald-100' },
  { key: 'space', label: 'Space Explorer', icon: Rocket, colorClass: 'bg-blue-50 border-blue-300 text-blue-950 hover:bg-blue-100' },
  { key: 'puppy', label: 'Friendly Puppy', icon: Dog, colorClass: 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100' },
  { key: 'ocean', label: 'Ocean Adventure', icon: Waves, colorClass: 'bg-sky-50 border-sky-300 text-sky-950 hover:bg-sky-100' },
];

export function ReadingMission({
  initialActivity,
  spellingWords,
  aiFeaturesEnabled,
  aiIllustrationsEnabled,
  customStories,
  onAddCustomStory,
  onCompleteTask,
  onCelebrate,
}: ReadingMissionProps) {
  const [activity, setActivity] = useState<'blends' | 'sentences' | 'stories'>(
    initialActivity === 'sentences' || initialActivity === 'stories' ? initialActivity : 'blends'
  );

  // Activity A: Tap-to-Blend state
  const [wordIndex, setWordIndex] = useState(0);
  const [activeTileIndex, setActiveTileIndex] = useState<number | null>(null);
  const [isSweeping, setIsSweeping] = useState(false);
  const [blendedWordsDone, setBlendedWordsDone] = useState<string[]>([]);

  // Activity B: Sentence Expander state
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [selectedChipIds, setSelectedChipIds] = useState<string[]>([]);
  const [capitalizeFirst, setCapitalizeFirst] = useState(false);
  const [punctuation, setPunctuation] = useState<'' | '.' | '!' | '?'>('');
  const [sentenceChecked, setSentenceChecked] = useState<{
    passed: boolean;
    hasCapital: boolean;
    hasPunctuation: boolean;
    hasStarterAndDetail: boolean;
    goodOrder: boolean;
    message: string;
  } | null>(null);
  const [aiSentenceCoach, setAiSentenceCoach] = useState<{ praise: string; stretchIdea: string } | null>(null);
  const [aiSentenceLoading, setAiSentenceLoading] = useState(false);
  const [aiSentenceError, setAiSentenceError] = useState<string | null>(null);

  // Activity C: Mini Decodable Stories state
  const allStories = useMemo(() => [...customStories, ...DECODABLE_STORIES], [customStories]);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyAnswers, setStoryAnswers] = useState<Record<string, number>>({});
  const [storyCelebratedIds, setStoryCelebratedIds] = useState<string[]>([]);
  const [storyGenerating, setStoryGenerating] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [storyNotice, setStoryNotice] = useState<string | null>(null);

  const safeWords = spellingWords.length > 0 ? spellingWords : ['grin', 'spin', 'frog'];
  const currentWordRaw = safeWords[wordIndex % safeWords.length];
  const parsedWord = useMemo(() => parseWordToTiles(currentWordRaw), [currentWordRaw]);

  const challenge = SENTENCE_CHALLENGES[challengeIndex % SENTENCE_CHALLENGES.length];
  const story = allStories[storyIndex % allStories.length];

  // Activity A handlers
  const handleTapTile = (idx: number) => {
    if (isSweeping) return;
    const tile = parsedWord.tiles[idx];
    if (!tile) return;
    playTapSound();
    setActiveTileIndex(idx);
    speakPhoneme(tile.display, tile.spoken);
    window.setTimeout(() => {
      setActiveTileIndex((cur) => (cur === idx ? null : cur));
    }, 650);
  };

  const handleBlendWholeWord = () => {
    if (isSweeping || parsedWord.tiles.length === 0) return;
    setIsSweeping(true);

    parsedWord.tiles.forEach((_tile, idx) => {
      window.setTimeout(() => {
        setActiveTileIndex(idx);
        playTapSound();
      }, idx * 290);
    });

    const totalDelay = parsedWord.tiles.length * 290 + 180;
    window.setTimeout(() => {
      setActiveTileIndex(null);
      setIsSweeping(false);
      speakText(parsedWord.word, { rate: 0.82 });
      playSuccessChime();
      if (!blendedWordsDone.includes(parsedWord.word)) {
        setBlendedWordsDone((prev) => [...prev, parsedWord.word]);
        onCompleteTask('blends');
        onCelebrate();
      }
    }, totalDelay);
  };

  // Activity B helpers & handlers
  const chosenChips: SentenceChip[] = selectedChipIds
    .map((id) => challenge.chips.find((c) => c.id === id))
    .filter((c): c is SentenceChip => Boolean(c));

  const builtSentenceText = useMemo(() => {
    if (chosenChips.length === 0) return '';
    const joined = chosenChips.map((c) => c.text).join(' ');
    const formatted = capitalizeFirst
      ? joined.charAt(0).toUpperCase() + joined.slice(1)
      : joined;
    return `${formatted}${punctuation}`;
  }, [chosenChips, capitalizeFirst, punctuation]);

  const handleToggleChip = (chipId: string) => {
    playTapSound();
    setSentenceChecked(null);
    setAiSentenceCoach(null);
    setAiSentenceError(null);
    setSelectedChipIds((prev) =>
      prev.includes(chipId) ? prev.filter((id) => id !== chipId) : [...prev, chipId]
    );
  };

  const handleMoveChip = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selectedChipIds.length) return;
    playTapSound();
    setSentenceChecked(null);
    setAiSentenceCoach(null);
    setSelectedChipIds((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
  };

  const handleCheckSentence = async () => {
    const hasCapital = capitalizeFirst && chosenChips.length > 0;
    const hasPunctuation = punctuation === '.' || punctuation === '!' || punctuation === '?';
    const hasStarter = chosenChips.some((c) => c.role === 'starter');
    const hasConjunction = chosenChips.some((c) => c.role === 'conjunction');
    const hasModifier = chosenChips.some((c) => c.role === 'adjective' || c.role === 'preposition');
    const hasStarterAndDetail = hasStarter && (hasConjunction || hasModifier) && chosenChips.length >= 5;

    const indices = chosenChips.map((c) => challenge.chips.findIndex((orig) => orig.id === c.id));
    let inversions = 0;
    for (let i = 0; i < indices.length - 1; i += 1) {
      if (indices[i] > indices[i + 1]) inversions += 1;
    }
    const firstIsConjunction = chosenChips[0]?.role === 'conjunction';
    const lastIsConjunction = chosenChips[chosenChips.length - 1]?.role === 'conjunction';
    const goodOrder = chosenChips.length >= 4 && !firstIsConjunction && !lastIsConjunction && inversions <= 1;

    const passed = hasCapital && hasPunctuation && hasStarterAndDetail && goodOrder;

    if (passed) {
      playSuccessChime();
      setSentenceChecked({
        passed: true,
        hasCapital,
        hasPunctuation,
        hasStarterAndDetail,
        goodOrder,
        message: 'Level 4 Sentence! Capital start, clear word order, great expanding details, and ending punctuation!',
      });
      speakText(`Awesome sentence! ${builtSentenceText}`);
      onCompleteTask('sentences');
      onCelebrate();
    } else {
      playGentleTryAgain();
      const missingParts: string[] = [];
      if (!hasCapital) missingParts.push('turn on Capital First Letter');
      if (!hasPunctuation) missingParts.push('pick ending punctuation');
      if (!hasStarterAndDetail) missingParts.push(`use "${challenge.starterWord}" plus detail words`);
      if (!goodOrder) missingParts.push('check the word order so it reads smoothly');
      const msg = `Almost there! Remember to ${missingParts.join(', ')}.`;
      setSentenceChecked({
        passed: false,
        hasCapital,
        hasPunctuation,
        hasStarterAndDetail,
        goodOrder,
        message: msg,
      });
      speakText(msg);
    }

    // Trigger warm AI Writing Coach feedback automatically if AI is enabled and sentence has words
    if (aiFeaturesEnabled && builtSentenceText.trim().length > 0) {
      setAiSentenceLoading(true);
      setAiSentenceError(null);
      try {
        const fb = await fetchSentenceFeedback(builtSentenceText, challenge.starterWord, passed);
        setAiSentenceCoach(fb);
      } catch (err) {
        setAiSentenceError(err instanceof Error ? err.message : 'AI Writing Coach is resting right now.');
      } finally {
        setAiSentenceLoading(false);
      }
    }
  };

  const handleSwitchChallenge = (nextIdx: number) => {
    playTapSound();
    setChallengeIndex(nextIdx);
    setSelectedChipIds([]);
    setCapitalizeFirst(false);
    setPunctuation('');
    setSentenceChecked(null);
    setAiSentenceCoach(null);
    setAiSentenceError(null);
  };

  // Activity C handlers
  const handleGenerateAiStory = async (theme: StoryThemeKey, label: string) => {
    if (!aiFeaturesEnabled || storyGenerating) return;
    playTapSound();
    setStoryGenerating(true);
    setStoryError(null);
    setStoryNotice(null);
    speakText(
      aiIllustrationsEnabled
        ? `Writing a brand-new ${label} story with your weekly words and painting a picture!`
        : `Writing a brand-new ${label} story with your weekly spelling words!`
    );
    try {
      const res = await fetchGeneratedStory(theme, safeWords, aiIllustrationsEnabled);
      onAddCustomStory(res.story);
      setStoryIndex(0);
      playMilestoneFanfare();
      onCelebrate();
      if (res.illustrationWarning) {
        setStoryNotice(res.illustrationWarning);
      } else {
        setStoryNotice(`Your brand-new story "${res.story.title}" is ready to read!`);
      }
      speakText(`Your new story ${res.story.title} is ready!`);
    } catch (err) {
      setStoryError(err instanceof Error ? err.message : 'Could not create a new story right now.');
    } finally {
      setStoryGenerating(false);
    }
  };

  const handleSelectStoryAnswer = (questionId: string, choiceIdx: number, correctIdx: number) => {
    setStoryAnswers((prev) => ({ ...prev, [questionId]: choiceIdx }));
    if (choiceIdx === correctIdx) {
      playSuccessChime();
      const nextMap = { ...storyAnswers, [questionId]: choiceIdx };
      const allCorrect = story.questions.every((q) => nextMap[q.id] === q.correctIndex);
      if (allCorrect && !storyCelebratedIds.includes(story.id)) {
        setStoryCelebratedIds((prev) => [...prev, story.id]);
        onCompleteTask('stories');
        onCelebrate();
        speakText('Super reader! You answered every Story Chat question!');
      }
    } else {
      playGentleTryAgain();
    }
  };

  const renderHighlightedSentence = (sentence: string, focusWords: string[]) => {
    const tokens = sentence.split(/(\s+)/);
    return tokens.map((tok, i) => {
      const clean = tok.toLowerCase().replace(/[^a-z]/g, '');
      if (clean && focusWords.includes(clean)) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => {
              playTapSound();
              speakText(clean, { rate: 0.82 });
            }}
            className="inline px-1.5 py-0.5 mx-0.5 rounded-lg bg-amber-100 text-amber-950 font-bold hover:bg-amber-200 transition-colors underline decoration-amber-400 decoration-2 underline-offset-2"
          >
            {tok}
          </button>
        );
      }
      return <span key={i}>{tok}</span>;
    });
  };

  return (
    <div className="space-y-6">
      {/* 3-Activity Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Reading & Spelling Mission Activities"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-1.5 bg-slate-200/70 rounded-2xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activity === 'blends'}
          onClick={() => {
            playTapSound();
            setActivity('blends');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-xl font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
            activity === 'blends'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <Layers className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>A · Tap-to-Blend</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activity === 'sentences'}
          onClick={() => {
            playTapSound();
            setActivity('sentences');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-xl font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
            activity === 'sentences'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <PenTool className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>B · Sentence Expander</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activity === 'stories'}
          onClick={() => {
            playTapSound();
            setActivity('stories');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-xl font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
            activity === 'stories'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>C · Decodable Stories</span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* ACTIVITY A: TAP-TO-BLEND SOUND TILES                              */}
      {/* ================================================================= */}
      {activity === 'blends' && (
        <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-blue-700">
                {parsedWord.categoryLabel} · Word {(wordIndex % safeWords.length) + 1} of {safeWords.length}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Tap-to-Blend Sound Tiles
              </h2>
            </div>
            <ReadAloudButton
              text={`Tap each letter or blend tile to hear its sound. Then tap the big Blend the Whole Word bar to read ${parsedWord.word}!`}
              label="Read Instructions"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {safeWords.map((w, idx) => {
              const selected = idx === wordIndex % safeWords.length;
              const done = blendedWordsDone.includes(w);
              return (
                <button
                  key={`${w}-${idx}`}
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setWordIndex(idx);
                    setActiveTileIndex(null);
                  }}
                  className={`min-h-[48px] px-4 py-2 rounded-2xl font-display font-bold text-base border transition-all inline-flex items-center gap-1.5 ${
                    selected
                      ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                      : done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {done && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  <span>{w}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-10 flex flex-col items-center gap-7">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {parsedWord.tiles.map((tile, idx) => {
                const isLit = activeTileIndex === idx;
                const kindStyles: Record<typeof tile.kind, string> = {
                  blend: 'bg-sky-100 border-sky-400 text-sky-950',
                  digraph: 'bg-indigo-100 border-indigo-400 text-indigo-950',
                  vowel: 'bg-amber-100 border-amber-400 text-amber-950',
                  'silent-e': 'bg-rose-100 border-rose-300 border-dashed text-rose-900',
                  consonant: 'bg-white border-slate-300 text-slate-900',
                };
                const kindLabel: Record<typeof tile.kind, string> = {
                  blend: 'Blend',
                  digraph: 'Digraph',
                  vowel: 'Vowel',
                  'silent-e': 'Silent e',
                  consonant: 'Sound',
                };
                return (
                  <button
                    key={`${tile.display}-${idx}`}
                    type="button"
                    onClick={() => handleTapTile(idx)}
                    className={`min-w-[82px] sm:min-w-[104px] min-h-[104px] sm:min-h-[120px] px-4 py-3 rounded-3xl border-3 flex flex-col items-center justify-center transition-all duration-150 active:scale-95 shadow-xs ${
                      isLit
                        ? 'bg-amber-400 border-amber-600 text-slate-950 -translate-y-2 shadow-md'
                        : kindStyles[tile.kind]
                    }`}
                  >
                    <span className="font-display text-4xl sm:text-5xl font-extrabold leading-none">
                      {tile.display}
                    </span>
                    <span className="text-xs font-semibold mt-2 opacity-80">
                      {kindLabel[tile.kind]}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleBlendWholeWord}
              disabled={isSweeping}
              className="w-full max-w-md min-h-[60px] px-6 py-4 rounded-2xl bg-blue-600 text-white font-display text-xl font-bold hover:bg-blue-700 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-3 shadow-sm disabled:opacity-75"
            >
              <Sparkles className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{isSweeping ? 'Blending Sounds...' : `Sweep & Blend: "${parsedWord.word}"`}</span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between w-full max-w-md pt-1">
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setWordIndex((i) => (i - 1 + safeWords.length) % safeWords.length);
                }}
                className="min-h-[48px] px-4 py-2 rounded-2xl bg-white border border-slate-300 text-slate-800 font-semibold inline-flex items-center gap-2 hover:bg-slate-100"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setWordIndex((i) => (i + 1) % safeWords.length);
                }}
                className="min-h-[48px] px-4 py-2 rounded-2xl bg-white border border-slate-300 text-slate-800 font-semibold inline-flex items-center gap-2 hover:bg-slate-100"
              >
                <span>Next Word</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* ACTIVITY B: SENTENCE EXPANDER + AI WRITING COACH                  */}
      {/* ================================================================= */}
      {activity === 'sentences' && (
        <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-blue-700">
                Starter Word: “{challenge.starterWord}” · Challenge {(challengeIndex % SENTENCE_CHALLENGES.length) + 1} of{' '}
                {SENTENCE_CHALLENGES.length}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Sentence Expander
              </h2>
              <p className="text-base text-slate-600 mt-1">{challenge.prompt}</p>
            </div>
            <ReadAloudButton text={challenge.prompt} label="Read Prompt" />
          </div>

          <div className="flex flex-wrap gap-2">
            {SENTENCE_CHALLENGES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchChallenge(idx)}
                className={`min-h-[48px] px-4 py-2 rounded-2xl font-display font-bold text-base border transition-colors ${
                  idx === challengeIndex % SENTENCE_CHALLENGES.length
                    ? 'bg-blue-600 border-blue-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                }`}
              >
                Word: {item.starterWord}
              </button>
            ))}
          </div>

          <div className="rounded-3xl bg-slate-50 border-2 border-dashed border-slate-300 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-bold text-base text-slate-800">Your Sentence:</p>
              <div className="flex items-center gap-2">
                {builtSentenceText && (
                  <ReadAloudButton text={builtSentenceText} label="Hear My Sentence" size="sm" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setSelectedChipIds([]);
                    setCapitalizeFirst(false);
                    setPunctuation('');
                    setSentenceChecked(null);
                    setAiSentenceCoach(null);
                    setAiSentenceError(null);
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-white border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {chosenChips.length === 0 ? (
              <p className="text-slate-500 text-lg py-4 text-center">
                Tap word chips below to build a super expanded sentence!
              </p>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-white border border-slate-200 text-2xl sm:text-3xl font-display font-bold text-slate-900 leading-snug">
                  {builtSentenceText}
                </div>
                <div className="flex flex-wrap gap-2">
                  {chosenChips.map((chip, idx) => (
                    <div
                      key={chip.id}
                      className="inline-flex items-center rounded-2xl bg-blue-50 border border-blue-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => handleMoveChip(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${chip.text} left`}
                        className="min-h-[44px] px-2 text-blue-700 hover:bg-blue-100 disabled:opacity-30"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleChip(chip.id)}
                        className="min-h-[44px] px-2.5 font-display font-bold text-base text-slate-900 hover:text-rose-700"
                        title="Tap to remove"
                      >
                        {idx === 0 && capitalizeFirst
                          ? chip.text.charAt(0).toUpperCase() + chip.text.slice(1)
                          : chip.text}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveChip(idx, 1)}
                        disabled={idx === chosenChips.length - 1}
                        aria-label={`Move ${chip.text} right`}
                        className="min-h-[44px] px-2 text-blue-700 hover:bg-blue-100 disabled:opacity-30"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="space-y-3">
            <p className="font-display font-bold text-base text-slate-800">
              Tap word chips (Starter word, Conjunctions, Adjectives & Prepositions):
            </p>
            <div className="flex flex-wrap gap-2.5">
              {challenge.chips.map((chip) => {
                const used = selectedChipIds.includes(chip.id);
                const roleStyles: Record<SentenceChip['role'], string> = {
                  starter: 'bg-amber-100 border-amber-400 text-amber-950',
                  conjunction: 'bg-emerald-100 border-emerald-400 text-emerald-950',
                  adjective: 'bg-sky-100 border-sky-300 text-sky-950',
                  preposition: 'bg-indigo-100 border-indigo-300 text-indigo-950',
                  subject: 'bg-white border-slate-300 text-slate-900',
                  verb: 'bg-white border-slate-300 text-slate-900',
                  detail: 'bg-white border-slate-300 text-slate-900',
                };
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleToggleChip(chip.id)}
                    className={`min-h-[52px] px-4 py-2.5 rounded-2xl border-2 font-display font-bold text-lg transition-all active:scale-95 ${
                      used
                        ? 'opacity-40 bg-slate-100 border-slate-200 text-slate-500'
                        : `${roleStyles[chip.role]} hover:shadow-xs`
                    }`}
                  >
                    <span>{chip.text}</span>
                    {(chip.role === 'conjunction' ||
                      chip.role === 'adjective' ||
                      chip.role === 'preposition' ||
                      chip.role === 'starter') && (
                      <span className="ml-2 text-xs font-sans font-semibold opacity-75">
                        ({chip.role})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <p className="text-sm font-bold text-slate-700">1. Capital First Letter</p>
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setCapitalizeFirst((c) => !c);
                  setSentenceChecked(null);
                }}
                className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 font-display font-bold text-base transition-all ${
                  capitalizeFirst
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                }`}
              >
                {capitalizeFirst ? 'Capital First Letter: ON (A)' : 'Tap to Capitalize First Letter (a -> A)'}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold text-slate-700">2. Pick Ending Punctuation</p>
              <div className="grid grid-cols-3 gap-2.5">
                {(['.', '!', '?'] as const).map((mark) => (
                  <button
                    key={mark}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setPunctuation(mark);
                      setSentenceChecked(null);
                    }}
                    className={`min-h-[52px] rounded-2xl border-2 font-display text-2xl font-extrabold transition-all ${
                      punctuation === mark
                        ? 'bg-blue-600 border-blue-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900 hover:bg-blue-50'
                    }`}
                  >
                    {mark}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleCheckSentence}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-blue-600 text-white font-display font-bold text-lg hover:bg-blue-700 active:scale-[0.98] transition-all inline-flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>Check My Sentence!</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchChallenge((challengeIndex + 1) % SENTENCE_CHALLENGES.length)}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200 inline-flex items-center gap-2"
            >
              <span>Try Another Starter Word</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Automatic Grammar Check + AI Writing Coach */}
          {sentenceChecked && (
            <div className="space-y-3">
              <div
                className={`rounded-2xl p-5 border space-y-3 ${
                  sentenceChecked.passed
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <p className="font-display font-bold text-lg">{sentenceChecked.message}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm font-semibold">
                  {[
                    { ok: sentenceChecked.hasCapital, label: 'Capital first letter' },
                    { ok: sentenceChecked.hasPunctuation, label: 'Ending punctuation (. ! ?)' },
                    { ok: sentenceChecked.hasStarterAndDetail, label: 'Starter word + expanding details' },
                    { ok: sentenceChecked.goodOrder, label: 'Smooth word order' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center gap-2">
                      {row.ok ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
                      )}
                      <span>{row.label}</span>
                    </div>
                  ))}
                </div>
                {!sentenceChecked.passed && (
                  <p className="text-sm text-slate-700 pt-1">
                    Example idea: <span className="font-semibold">“{challenge.exampleSentence}”</span>
                  </p>
                )}
              </div>

              {aiFeaturesEnabled && (
                <div className="rounded-2xl bg-blue-50/90 border border-blue-200 p-5">
                  {aiSentenceLoading ? (
                    <div className="flex items-center gap-3 text-blue-900 font-semibold">
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>AI Writing Coach is reading your sentence...</span>
                    </div>
                  ) : aiSentenceError ? (
                    <p className="text-sm font-semibold text-rose-700">{aiSentenceError}</p>
                  ) : aiSentenceCoach ? (
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800">
                          <Sparkles className="w-4 h-4" />
                          <span>AI Writing Coach Praise & Idea</span>
                        </div>
                        <p className="text-base font-bold text-slate-900">{aiSentenceCoach.praise}</p>
                        <p className="text-sm sm:text-base text-slate-700">
                          Next Level Idea: {aiSentenceCoach.stretchIdea}
                        </p>
                      </div>
                      <ReadAloudButton
                        text={`${aiSentenceCoach.praise} Here is a fun next-level idea: ${aiSentenceCoach.stretchIdea}`}
                        label="Hear Coach"
                        size="sm"
                      />
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* ACTIVITY C: MINI DECODABLE STORIES + AI STORY & ART GENERATOR     */}
      {/* ================================================================= */}
      {activity === 'stories' && (
        <section className="space-y-6">
          {/* AI Decodable Story Generator Card (Zero Typing — Big Theme Buttons!) */}
          {aiFeaturesEnabled && (
            <div className="rounded-3xl bg-white border border-blue-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Wand2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-700">
                      AI Story Maker · Uses Your Weekly Spelling Words
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                      Tap a Theme to Create a Brand-New Story!
                    </h3>
                  </div>
                </div>
                <ReadAloudButton
                  text="Tap any theme button—Sunny Forest, Space Explorer, Friendly Puppy, or Ocean Adventure—to write a brand-new decodable story with your weekly spelling words and a custom illustration!"
                  label="Read Choices"
                  size="sm"
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {STORY_THEMES.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      disabled={storyGenerating}
                      onClick={() => handleGenerateAiStory(t.key, t.label)}
                      className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.97] disabled:opacity-55 ${t.colorClass}`}
                    >
                      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {storyGenerating && (
                <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-center gap-3 text-blue-950 font-semibold">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600 shrink-0" />
                  <span>
                    {aiIllustrationsEnabled
                      ? 'Writing your custom 1st-grade story and painting a storybook illustration...'
                      : 'Writing your custom 1st-grade story with your weekly words...'}
                  </span>
                </div>
              )}

              {storyNotice && !storyGenerating && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-emerald-950 text-sm font-semibold">
                  {storyNotice}
                </div>
              )}

              {storyError && !storyGenerating && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-rose-900 text-sm font-semibold">
                  {storyError}
                </div>
              )}
            </div>
          )}

          {/* Story Picker (Built-in + AI-Created Stories) */}
          <div className="flex flex-wrap gap-2.5">
            {allStories.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setStoryIndex(idx);
                }}
                className={`min-h-[48px] px-4 py-2.5 rounded-2xl font-display font-bold text-base border transition-colors inline-flex items-center gap-2 ${
                  idx === storyIndex % allStories.length
                    ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {st.isAiGenerated && (
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{st.title}</span>
              </button>
            ))}
          </div>

          {/* Illustrated Story Card */}
          <article className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5 bg-gradient-to-br from-sky-100 to-amber-50 min-h-[240px]">
                <img
                  src={story.imagePath}
                  alt={story.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-amber-800">
                      Blend Words: {story.focusWords.join(' · ')}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                      {story.title}
                    </h2>
                  </div>
                  <ReadAloudButton
                    text={`${story.title}. ${story.sentences.join(' ')}`}
                    label="Read Whole Story"
                    variant="solid"
                  />
                </div>

                <p className="text-sm text-slate-500">
                  Tap any golden word to hear it blended, or tap the speaker beside a sentence!
                </p>

                <div className="space-y-3">
                  {story.sentences.map((sentence, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100"
                    >
                      <button
                        type="button"
                        onClick={() => speakText(sentence, { rate: 0.85 })}
                        aria-label={`Read sentence ${idx + 1}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                      <p className="text-lg sm:text-xl leading-relaxed text-slate-900 pt-1">
                        {renderHighlightedSentence(sentence, story.focusWords)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>

          {/* 3 Interactive Story Chat Comprehension Cards */}
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Story Chat · 3 Thinking Questions
              </h3>
              <p className="text-slate-600 text-base">
                Answer 1 detail question, 1 why/how question, and 1 character feelings question!
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {story.questions.map((q) => {
                const picked = storyAnswers[q.id];
                const isCorrect = picked === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-blue-700">{q.type}</span>
                        <ReadAloudButton
                          text={`${q.type}. ${q.question} Choices are: ${q.choices.join(', or ')}.`}
                          label="Listen"
                          size="sm"
                        />
                      </div>
                      <h4 className="font-display font-bold text-lg sm:text-xl text-slate-900 leading-snug">
                        {q.question}
                      </h4>

                      <div className="space-y-2.5 pt-1">
                        {q.choices.map((choice, cIdx) => {
                          const isSelected = picked === cIdx;
                          const isRightChoice = isSelected && cIdx === q.correctIndex;
                          const isWrongChoice = isSelected && cIdx !== q.correctIndex;
                          return (
                            <button
                              key={choice}
                              type="button"
                              onClick={() => handleSelectStoryAnswer(q.id, cIdx, q.correctIndex)}
                              className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 text-left font-semibold text-base transition-all ${
                                isRightChoice
                                  ? 'bg-emerald-600 border-emerald-700 text-white'
                                  : isWrongChoice
                                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                                    : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-blue-400 hover:bg-blue-50'
                              }`}
                            >
                              {choice}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {picked !== undefined && (
                      <div
                        className={`p-3.5 rounded-2xl text-sm font-semibold ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-950 border border-emerald-200'
                            : 'bg-amber-50 text-amber-950 border border-amber-200'
                        }`}
                      >
                        {isCorrect ? q.feedback : 'Look back at the story clues and try another choice!'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
