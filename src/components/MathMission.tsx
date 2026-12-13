import { useState, useEffect, useRef } from 'react';
import {
  Play,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lightbulb,
  Scale,
  Calculator,
  ArrowRight,
  HelpCircle,
  PauseCircle,
  Volume2,
  Sparkles,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  BALANCE_PUZZLES,
  BalancePuzzle,
  MISSING_NUMBER_PROBLEMS,
  MissingNumberProblem,
  STRATEGY_BADGES,
  StrategyBadge,
  getSafeYouTubeEmbedUrl,
} from '../data/curriculum';
import { ReadAloudButton } from './ReadAloudButton';
import { playGentleTryAgain, playSuccessChime, playTapSound } from '../utils/sound';
import { speakText } from '../utils/speech';
import {
  fetchFreshBalancePuzzles,
  fetchFreshMissingProblems,
  fetchMathHint,
} from '../utils/aiClient';

interface MathMissionProps {
  initialActivity?: string;
  mathVideoUrl: string;
  parentVoiceTipText: string;
  parentVoiceAudioDataUrl: string | null;
  pauseBeforeTapEnabled: boolean;
  aiFeaturesEnabled: boolean;
  customMissingProblems: MissingNumberProblem[];
  customBalancePuzzles: BalancePuzzle[];
  onSaveCustomMissingProblems: (problems: MissingNumberProblem[]) => void;
  onSaveCustomBalancePuzzles: (puzzles: BalancePuzzle[]) => void;
  onMissingSolved: () => void;
  onBalanceSolved: () => void;
  onCelebrate: () => void;
}

export function MathMission({
  initialActivity,
  mathVideoUrl,
  parentVoiceTipText,
  parentVoiceAudioDataUrl,
  pauseBeforeTapEnabled,
  aiFeaturesEnabled,
  customMissingProblems,
  customBalancePuzzles,
  onSaveCustomMissingProblems,
  onSaveCustomBalancePuzzles,
  onMissingSolved,
  onBalanceSolved,
  onCelebrate,
}: MathMissionProps) {
  const [activity, setActivity] = useState<'missing' | 'balance'>(
    initialActivity === 'balance' ? 'balance' : 'missing'
  );
  const [videoOpen, setVideoOpen] = useState(false);

  // Use starter or AI-generated sets
  const [useAiMissingSet, setUseAiMissingSet] = useState(customMissingProblems.length > 0);
  const [useAiBalanceSet, setUseAiBalanceSet] = useState(customBalancePuzzles.length > 0);

  // Pause & Try warm-up gate state
  const [pauseReady, setPauseReady] = useState(!pauseBeforeTapEnabled);
  const [pauseSeconds, setPauseSeconds] = useState(3);

  // Activity A: Missing Number state
  const [missingIndex, setMissingIndex] = useState(0);
  const [missingSolved, setMissingSolved] = useState(false);
  const [missingFeedback, setMissingFeedback] = useState<string | null>(null);
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyBadge | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [tappedNumberLine, setTappedNumberLine] = useState<number | null>(null);

  // Activity B: Equal Sign Balance Scale state
  const [balanceIndex, setBalanceIndex] = useState(0);
  const [balanceStage, setBalanceStage] = useState<'decide' | 'fix' | 'solved'>('decide');
  const [balanceFeedback, setBalanceFeedback] = useState<string | null>(null);
  const [fixedRightB, setFixedRightB] = useState<number | null>(null);

  // AI Coach Hint & Puzzle Generation states
  const [aiHint, setAiHint] = useState<{ hint: string; strategyTip: string } | null>(null);
  const [aiHintLoading, setAiHintLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [generatingSet, setGeneratingSet] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (initialActivity === 'balance' || initialActivity === 'missing') {
      setActivity(initialActivity);
    }
  }, [initialActivity]);

  // Clear AI hint & reset Pause & Try timer when switching problems
  useEffect(() => {
    setAiHint(null);
    setAiError(null);
    if (!pauseBeforeTapEnabled) {
      setPauseReady(true);
      return;
    }
    setPauseReady(false);
    setPauseSeconds(3);
  }, [missingIndex, balanceIndex, activity, pauseBeforeTapEnabled, useAiMissingSet, useAiBalanceSet]);

  useEffect(() => {
    if (pauseReady || !pauseBeforeTapEnabled) return;
    if (pauseSeconds <= 0) {
      setPauseReady(true);
      return;
    }
    const t = window.setTimeout(() => setPauseSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [pauseReady, pauseSeconds, pauseBeforeTapEnabled]);

  const activeMissingList =
    useAiMissingSet && customMissingProblems.length > 0
      ? customMissingProblems
      : MISSING_NUMBER_PROBLEMS;

  const activeBalanceList =
    useAiBalanceSet && customBalancePuzzles.length > 0
      ? customBalancePuzzles
      : BALANCE_PUZZLES;

  const embedUrl = getSafeYouTubeEmbedUrl(mathVideoUrl);
  const problem = activeMissingList[missingIndex % activeMissingList.length];
  const puzzle = activeBalanceList[balanceIndex % activeBalanceList.length];

  const handlePlayParentVoice = () => {
    if (parentVoiceAudioDataUrl) {
      try {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => speakText(parentVoiceTipText));
        }
      } catch {
        speakText(parentVoiceTipText);
      }
    } else {
      speakText(parentVoiceTipText);
    }
  };

  // AI Math Strategy Hint Handler
  const handleAskAiCoach = async () => {
    if (!aiFeaturesEnabled || aiHintLoading) return;
    playTapSound();
    setAiHintLoading(true);
    setAiError(null);
    try {
      const equationText =
        activity === 'missing'
          ? problem.resultOnLeft
            ? `__ = ${problem.leftA} ${problem.op} ${problem.leftB}`
            : `${problem.leftA ?? '__'} ${problem.op} ${problem.leftB ?? '__'} = ${problem.rightResult}`
          : `${puzzle.leftA} ${puzzle.leftOp} ${puzzle.leftB} = ${puzzle.rightA} ${puzzle.rightOp} ${puzzle.rightB}`;

      const res = await fetchMathHint(activity, equationText);
      setAiHint(res);
      speakText(`${res.strategyTip}. ${res.hint}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not reach the Math Coach right now.');
    } finally {
      setAiHintLoading(false);
    }
  };

  // Fresh Custom AI Puzzles Handler
  const handleGenerateFreshSet = async () => {
    if (!aiFeaturesEnabled || generatingSet) return;
    playTapSound();
    setGeneratingSet(true);
    setAiError(null);
    try {
      if (activity === 'missing') {
        const res = await fetchFreshMissingProblems();
        onSaveCustomMissingProblems(res.problems);
        setUseAiMissingSet(true);
        setMissingIndex(0);
        setMissingSolved(false);
        setMissingFeedback(null);
        setSelectedStrategy(null);
        setShowHint(false);
        setTappedNumberLine(null);
        playSuccessChime();
        speakText('Your brand-new missing number practice set is ready!');
      } else {
        const res = await fetchFreshBalancePuzzles();
        onSaveCustomBalancePuzzles(res.puzzles);
        setUseAiBalanceSet(true);
        setBalanceIndex(0);
        setBalanceStage('decide');
        setBalanceFeedback(null);
        setFixedRightB(null);
        playSuccessChime();
        speakText('Your brand-new equal sign balance puzzles are ready!');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not generate a fresh math set right now.');
    } finally {
      setGeneratingSet(false);
    }
  };

  // Activity A handlers
  const handleSelectMissingChoice = (choice: number) => {
    if (missingSolved) return;
    if (choice === problem.answer) {
      playSuccessChime();
      setMissingSolved(true);
      setMissingFeedback(`Yes! ${problem.answer} makes the equation true! Now tap the strategy you used.`);
      speakText(`Awesome! ${problem.answer} is right! Tap the strategy badge you used.`);
      onMissingSolved();
      onCelebrate();
    } else {
      playGentleTryAgain();
      setShowHint(true);
      setMissingFeedback(`Nice try! Look at the blocks or count hops on the number line and try again.`);
      speakText(`Good try! Look at the number line or blocks for a clue, and try again.`);
    }
  };

  const handleSelectStrategy = (badge: StrategyBadge) => {
    playTapSound();
    setSelectedStrategy(badge);
    speakText(`You used ${badge}! Super math thinking!`);
  };

  const handleNextMissing = () => {
    playTapSound();
    setMissingIndex((i) => (i + 1) % activeMissingList.length);
    setMissingSolved(false);
    setMissingFeedback(null);
    setSelectedStrategy(null);
    setShowHint(false);
    setTappedNumberLine(null);
  };

  // Activity B helpers & handlers
  const evalExpr = (a: number, op: '+' | '-', b: number) => (op === '+' ? a + b : a - b);
  const activeRightB = fixedRightB ?? puzzle.rightB;
  const leftTotal = evalExpr(puzzle.leftA, puzzle.leftOp, puzzle.leftB);
  const rightTotal = evalExpr(puzzle.rightA, puzzle.rightOp, activeRightB);
  const currentlyBalanced = leftTotal === rightTotal;
  const tiltDegrees = currentlyBalanced ? 0 : leftTotal > rightTotal ? -10 : 10;

  const handleBalanceDecision = (userSaysBalanced: boolean) => {
    if (balanceStage !== 'decide') return;
    if (userSaysBalanced === puzzle.isBalanced) {
      if (puzzle.isBalanced) {
        playSuccessChime();
        setBalanceStage('solved');
        setBalanceFeedback(`Balanced! Both sides equal ${leftTotal}!`);
        speakText(`You got it! Both sides equal ${leftTotal}, so the scale is balanced!`);
        onBalanceSolved();
        onCelebrate();
      } else {
        playTapSound();
        setBalanceStage('fix');
        setBalanceFeedback(
          `Great catch! ${puzzle.leftA} ${puzzle.leftOp} ${puzzle.leftB} = ${leftTotal}, while ${puzzle.rightA} ${puzzle.rightOp} ${puzzle.rightB} = ${rightTotal}. Now tap a number tile to fix the right side!`
        );
        speakText(
          `Great catch! The two sides are not equal yet. Tap a number tile to fix the right side and balance the scale!`
        );
      }
    } else {
      playGentleTryAgain();
      setBalanceFeedback(
        `Let’s check both sides carefully! What is ${puzzle.leftA} ${puzzle.leftOp} ${puzzle.leftB}? And what is ${puzzle.rightA} ${puzzle.rightOp} ${puzzle.rightB}?`
      );
      speakText(
        `Pause and check both sides! Solve the left side first, then solve the right side.`
      );
    }
  };

  const handlePickFixTile = (tile: number) => {
    if (balanceStage !== 'fix') return;
    const testRight = evalExpr(puzzle.rightA, puzzle.rightOp, tile);
    setFixedRightB(tile);
    if (testRight === leftTotal) {
      playSuccessChime();
      setBalanceStage('solved');
      setBalanceFeedback(
        `Balanced! ${puzzle.leftA} ${puzzle.leftOp} ${puzzle.leftB} = ${leftTotal} and ${puzzle.rightA} ${puzzle.rightOp} ${tile} = ${testRight}!`
      );
      speakText(`Hooray! You fixed it! Both sides now equal ${leftTotal}!`);
      onBalanceSolved();
      onCelebrate();
    } else {
      playGentleTryAgain();
      setBalanceFeedback(
        `Almost! ${puzzle.rightA} ${puzzle.rightOp} ${tile} makes ${testRight}, and we want ${leftTotal}. Try another tile!`
      );
      speakText(`Almost! That makes ${testRight}, and we need ${leftTotal}. Try another number!`);
    }
  };

  const handleNextBalance = () => {
    playTapSound();
    setBalanceIndex((i) => (i + 1) % activeBalanceList.length);
    setBalanceStage('decide');
    setBalanceFeedback(null);
    setFixedRightB(null);
  };

  const hopStart = Math.min(problem.partA, problem.whole);
  const hopEnd = problem.whole;

  return (
    <div className="space-y-6">
      {/* Watch & Learn Strategy Card */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Play className="w-6 h-6 fill-current" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-700">Watch & Learn · Math Strategy</p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Missing Numbers & Equal Sign Superpower
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-0.5">{parentVoiceTipText}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {parentVoiceAudioDataUrl && <audio ref={audioRef} src={parentVoiceAudioDataUrl} className="hidden" />}
            <button
              type="button"
              onClick={handlePlayParentVoice}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-50 text-amber-950 border border-amber-300 font-semibold text-sm hover:bg-amber-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-5 h-5 text-amber-700" aria-hidden="true" />
              <span>{parentVoiceAudioDataUrl ? 'Play Coach Voice' : 'Hear Coach Tip'}</span>
            </button>
            <button
              type="button"
              onClick={() => setVideoOpen((v) => !v)}
              aria-expanded={videoOpen}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>{videoOpen ? 'Hide Video' : 'Watch Strategy Video'}</span>
              {videoOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {videoOpen && (
          <div className="px-5 pb-6 sm:px-6">
            {embedUrl ? (
              <div className="aspect-video w-full max-w-3xl mx-auto rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                <iframe
                  src={embedUrl}
                  title="1st Grade Missing Numbers Coaching Video"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-sm">
                Add a valid YouTube link in Parent Setup to display your custom coaching video here.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Activity Switcher */}
      <div
        role="tablist"
        aria-label="Math Mission Activities"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1.5 bg-slate-200/70 rounded-2xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activity === 'missing'}
          onClick={() => {
            playTapSound();
            setActivity('missing');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-xl font-display font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 transition-all whitespace-nowrap ${
            activity === 'missing'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <Calculator className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Activity A · Missing Numbers</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activity === 'balance'}
          onClick={() => {
            playTapSound();
            setActivity('balance');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-xl font-display font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 transition-all whitespace-nowrap ${
            activity === 'balance'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <Scale className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Activity B · Equal Sign Balance</span>
        </button>
      </div>

      {/* Pause & Try Before You Tap Banner */}
      {pauseBeforeTapEnabled && !pauseReady && (
        <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PauseCircle className="w-8 h-8 text-teal-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-display font-bold text-lg text-teal-950">
                Pause & Try Before You Tap ({pauseSeconds}s)
              </p>
              <p className="text-sm sm:text-base text-teal-800">
                Think of the answer in your head or count on the blocks before tapping a choice!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPauseReady(true)}
            className="min-h-[48px] px-4 py-2 rounded-2xl bg-teal-600 text-white font-semibold text-sm hover:bg-teal-700 whitespace-nowrap"
          >
            I Thought of My Answer!
          </button>
        </div>
      )}

      {/* AI Coach Error Banner */}
      {aiError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-rose-900 text-sm font-semibold">
          {aiError}
        </div>
      )}

      {/* ================================================================= */}
      {/* ACTIVITY A: MISSING-NUMBER EQUATIONS WITHIN 20                     */}
      {/* ================================================================= */}
      {activity === 'missing' && (
        <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                {useAiMissingSet && customMissingProblems.length > 0 ? 'AI Fresh Set' : 'Starter Set'} · Puzzle{' '}
                {(missingIndex % activeMissingList.length) + 1} of {activeMissingList.length}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Find the Missing Number
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ReadAloudButton text={problem.spokenPrompt} label="Read Problem" size="sm" />
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setShowHint((h) => !h);
                }}
                className="min-h-[48px] px-4 py-2 rounded-2xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Lightbulb className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <span>{showHint ? 'Hide Clue' : 'Show Clue'}</span>
              </button>
              {aiFeaturesEnabled && (
                <>
                  <button
                    type="button"
                    onClick={handleAskAiCoach}
                    disabled={aiHintLoading}
                    className="min-h-[48px] px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                  >
                    {aiHintLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>Ask My Math Coach</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateFreshSet}
                    disabled={generatingSet}
                    className="min-h-[48px] px-4 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-sm hover:bg-blue-100 inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                  >
                    {generatingSet ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>New AI Practice Set</span>
                  </button>
                </>
              )}
              {useAiMissingSet && customMissingProblems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setUseAiMissingSet(false);
                    setMissingIndex(0);
                    setMissingSolved(false);
                    setMissingFeedback(null);
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 whitespace-nowrap"
                >
                  Back to Starter Set
                </button>
              )}
            </div>
          </div>

          {/* AI Strategy Coach Card */}
          {aiHint && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-blue-800">
                  Math Coach Clue · {aiHint.strategyTip}
                </p>
                <p className="text-base sm:text-lg font-semibold text-slate-900">{aiHint.hint}</p>
              </div>
              <ReadAloudButton text={`${aiHint.strategyTip}. ${aiHint.hint}`} label="Hear Coach" size="sm" />
            </div>
          )}

          {/* Giant Equation Display */}
          <div className="rounded-3xl bg-slate-50 border border-slate-200 py-6 px-4 flex flex-wrap items-center justify-center gap-3 sm:gap-5 font-display text-4xl sm:text-6xl font-extrabold text-slate-900 tabular-nums">
            {problem.resultOnLeft ? (
              <>
                <span
                  className={`min-w-[72px] sm:min-w-[88px] h-[68px] sm:h-[82px] px-3 rounded-2xl border-3 flex items-center justify-center transition-colors ${
                    missingSolved
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                      : 'bg-amber-100 border-amber-400 border-dashed text-amber-900'
                  }`}
                >
                  {missingSolved ? problem.answer : '?'}
                </span>
                <span className="text-blue-600">=</span>
                <span>{problem.leftA}</span>
                <span className="text-slate-500">{problem.op}</span>
                <span>{problem.leftB}</span>
              </>
            ) : (
              <>
                {problem.leftA === null ? (
                  <span
                    className={`min-w-[72px] sm:min-w-[88px] h-[68px] sm:h-[82px] px-3 rounded-2xl border-3 flex items-center justify-center transition-colors ${
                      missingSolved
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                        : 'bg-amber-100 border-amber-400 border-dashed text-amber-900'
                    }`}
                  >
                    {missingSolved ? problem.answer : '?'}
                  </span>
                ) : (
                  <span>{problem.leftA}</span>
                )}
                <span className="text-slate-500">{problem.op}</span>
                {problem.leftB === null ? (
                  <span
                    className={`min-w-[72px] sm:min-w-[88px] h-[68px] sm:h-[82px] px-3 rounded-2xl border-3 flex items-center justify-center transition-colors ${
                      missingSolved
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                        : 'bg-amber-100 border-amber-400 border-dashed text-amber-900'
                    }`}
                  >
                    {missingSolved ? problem.answer : '?'}
                  </span>
                ) : (
                  <span>{problem.leftB}</span>
                )}
                <span className="text-blue-600">=</span>
                <span>{problem.rightResult}</span>
              </>
            )}
          </div>

          {showHint && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-base font-medium text-amber-950">{problem.hint}</p>
              <ReadAloudButton text={problem.hint} label="Read Clue" size="sm" />
            </div>
          )}

          {/* Visual Manipulatives Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-lg text-slate-900">Part-Part-Whole Blocks</h4>
                <span className="text-sm font-semibold text-slate-600 tabular-nums">
                  Whole: {problem.unknownPart === 'whole' && !missingSolved ? '?' : problem.whole}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500">Whole Total</p>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-wrap gap-1.5">
                  {Array.from({ length: problem.whole }, (_, idx) => (
                    <span
                      key={idx}
                      className={`w-5 h-5 rounded-md ${
                        problem.unknownPart === 'whole' && !missingSolved
                          ? 'bg-amber-200 border border-amber-400 border-dashed'
                          : 'bg-blue-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 tabular-nums">
                    Part 1: {problem.unknownPart === 'partA' && !missingSolved ? '?' : problem.partA}
                  </p>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 min-h-[54px] flex flex-wrap gap-1.5">
                    {Array.from({ length: problem.partA }, (_, idx) => (
                      <span
                        key={idx}
                        className={`w-4 h-4 rounded-sm ${
                          problem.unknownPart === 'partA' && !missingSolved
                            ? 'bg-amber-200 border border-amber-500 border-dashed'
                            : problem.unknownPart === 'partA'
                              ? 'bg-emerald-500'
                              : 'bg-sky-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 tabular-nums">
                    Part 2: {problem.unknownPart === 'partB' && !missingSolved ? '?' : problem.partB}
                  </p>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 min-h-[54px] flex flex-wrap gap-1.5">
                    {Array.from({ length: problem.partB }, (_, idx) => (
                      <span
                        key={idx}
                        className={`w-4 h-4 rounded-sm ${
                          problem.unknownPart === 'partB' && !missingSolved
                            ? 'bg-amber-200 border border-amber-500 border-dashed'
                            : problem.unknownPart === 'partB'
                              ? 'bg-emerald-500'
                              : 'bg-sky-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-lg text-slate-900">Number Line (0–20)</h4>
                <span className="text-xs font-semibold text-slate-500">Tap numbers to count hops!</span>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="min-w-[420px] pt-6 pb-2">
                  <svg viewBox="0 0 420 40" className="w-full h-10 overflow-visible" aria-hidden="true">
                    <line x1="10" y1="34" x2="410" y2="34" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                    {(showHint || missingSolved) &&
                      Array.from({ length: Math.max(0, hopEnd - hopStart) }, (_, i) => {
                        const n1 = hopStart + i;
                        const n2 = n1 + 1;
                        const x1 = 10 + (n1 / 20) * 400;
                        const x2 = 10 + (n2 / 20) * 400;
                        const mid = (x1 + x2) / 2;
                        return (
                          <path
                            key={i}
                            d={`M ${x1} 32 Q ${mid} 4 ${x2} 32`}
                            fill="none"
                            stroke={missingSolved ? '#059669' : '#D97706'}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                        );
                      })}
                  </svg>
                  <div className="grid grid-cols-11 sm:grid-cols-21 gap-0.5 mt-1">
                    {Array.from({ length: 21 }, (_, n) => {
                      const isKey =
                        n === problem.whole ||
                        (problem.unknownPart !== 'partA' && n === problem.partA) ||
                        (problem.unknownPart !== 'partB' && n === problem.partB);
                      const isTapped = tappedNumberLine === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            playTapSound();
                            setTappedNumberLine(n);
                          }}
                          className={`min-h-[40px] rounded-lg text-xs font-bold tabular-nums transition-colors ${
                            isTapped
                              ? 'bg-amber-400 text-slate-950'
                              : isKey
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-700 hover:bg-blue-50 border border-slate-200'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600">
                {tappedNumberLine !== null
                  ? `You tapped ${tappedNumberLine}. Count how many hops between the parts!`
                  : 'Blue markers show known numbers on the line.'}
              </p>
            </div>
          </div>

          {/* Number Choice Tiles */}
          <div className="space-y-3">
            <p className="font-display font-bold text-lg text-slate-900">Tap the missing number:</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {problem.choices.map((choice) => {
                const isCorrectSolved = missingSolved && choice === problem.answer;
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={!pauseReady || missingSolved}
                    onClick={() => handleSelectMissingChoice(choice)}
                    className={`min-h-[64px] rounded-2xl font-display text-3xl font-extrabold tabular-nums border-2 transition-all active:scale-[0.97] ${
                      isCorrectSolved
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-md'
                        : !pauseReady
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-300 text-slate-900 hover:border-blue-500 hover:bg-blue-50'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback + Strategy Badge Reflection */}
          {missingFeedback && (
            <div
              className={`rounded-2xl p-5 border space-y-4 ${
                missingSolved
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {missingSolved ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <HelpCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <p className="text-base sm:text-lg font-semibold">{missingFeedback}</p>
              </div>

              {missingSolved && (
                <div className="space-y-3 pt-2 border-t border-emerald-200/80">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display font-bold text-base sm:text-lg text-slate-900">
                      Which strategy did your brain use?
                    </p>
                    <ReadAloudButton
                      text="Which strategy did your brain use? Use Addition to Subtract, Count On, Make 10, or Fact Family?"
                      label="Read Choices"
                      size="sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {STRATEGY_BADGES.map((badge) => {
                      const active = selectedStrategy === badge.label;
                      return (
                        <button
                          key={badge.label}
                          type="button"
                          onClick={() => handleSelectStrategy(badge.label)}
                          className={`min-h-[56px] p-3.5 rounded-2xl border-2 text-left transition-all ${
                            active
                              ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-sm'
                              : 'bg-white border-emerald-200 text-slate-900 hover:border-emerald-400'
                          }`}
                        >
                          <p className="font-display font-bold text-base">{badge.label}</p>
                          <p className="text-xs sm:text-sm opacity-85 mt-0.5">{badge.tip}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleNextMissing}
                      className="min-h-[52px] px-6 py-3 rounded-2xl bg-blue-600 text-white font-semibold text-base hover:bg-blue-700 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>Next Equation</span>
                      <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* ACTIVITY B: EQUAL SIGN BALANCE SCALE                              */}
      {/* ================================================================= */}
      {activity === 'balance' && (
        <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                {useAiBalanceSet && customBalancePuzzles.length > 0 ? 'AI Fresh Set' : 'Starter Set'} · Scale{' '}
                {(balanceIndex % activeBalanceList.length) + 1} of {activeBalanceList.length}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Is the Equal Sign Balanced?
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ReadAloudButton text={puzzle.spokenEquation} label="Read Equation" size="sm" />
              {aiFeaturesEnabled && (
                <>
                  <button
                    type="button"
                    onClick={handleAskAiCoach}
                    disabled={aiHintLoading}
                    className="min-h-[48px] px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                  >
                    {aiHintLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>Ask My Math Coach</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateFreshSet}
                    disabled={generatingSet}
                    className="min-h-[48px] px-4 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-sm hover:bg-blue-100 inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
                  >
                    {generatingSet ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>New AI Practice Set</span>
                  </button>
                </>
              )}
              {useAiBalanceSet && customBalancePuzzles.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setUseAiBalanceSet(false);
                    setBalanceIndex(0);
                    setBalanceStage('decide');
                    setBalanceFeedback(null);
                    setFixedRightB(null);
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 whitespace-nowrap"
                >
                  Back to Starter Set
                </button>
              )}
            </div>
          </div>

          {aiHint && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-blue-800">
                  Math Coach Clue · {aiHint.strategyTip}
                </p>
                <p className="text-base sm:text-lg font-semibold text-slate-900">{aiHint.hint}</p>
              </div>
              <ReadAloudButton text={`${aiHint.strategyTip}. ${aiHint.hint}`} label="Hear Coach" size="sm" />
            </div>
          )}

          {/* Animated Balance Scale Stage */}
          <div className="rounded-3xl bg-slate-50 border border-slate-200 p-5 sm:p-8 flex flex-col items-center">
            <div className="w-full max-w-xl relative pt-4 pb-2">
              <div
                style={{ transform: `rotate(${tiltDegrees}deg)` }}
                className="transition-transform duration-500 ease-out origin-center"
              >
                <div className="grid grid-cols-11 items-end gap-2">
                  <div className="col-span-5 flex flex-col items-center">
                    <div
                      className={`w-full rounded-2xl border-2 px-3 py-4 text-center shadow-xs transition-colors ${
                        balanceStage === 'solved'
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-white border-blue-300'
                      }`}
                    >
                      <p className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
                        {puzzle.leftA} {puzzle.leftOp} {puzzle.leftB}
                      </p>
                      {(balanceStage === 'fix' || balanceStage === 'solved') && (
                        <p className="text-sm font-bold text-blue-700 mt-1 tabular-nums">
                          Total = {leftTotal}
                        </p>
                      )}
                    </div>
                    <div className="w-2 h-5 bg-slate-400" />
                  </div>

                  <div className="col-span-1 flex flex-col items-center justify-center pb-5">
                    <div
                      className={`w-12 h-12 rounded-2xl font-display text-3xl font-extrabold flex items-center justify-center shadow-sm ${
                        balanceStage === 'solved'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      =
                    </div>
                  </div>

                  <div className="col-span-5 flex flex-col items-center">
                    <div
                      className={`w-full rounded-2xl border-2 px-3 py-4 text-center shadow-xs transition-colors ${
                        balanceStage === 'solved'
                          ? 'bg-emerald-50 border-emerald-400'
                          : balanceStage === 'fix'
                            ? 'bg-amber-50 border-amber-400'
                            : 'bg-white border-blue-300'
                      }`}
                    >
                      <p className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums flex items-center justify-center gap-2">
                        <span>{puzzle.rightA}</span>
                        <span>{puzzle.rightOp}</span>
                        <span
                          className={
                            balanceStage === 'fix'
                              ? 'px-2.5 py-0.5 rounded-xl bg-amber-300 text-slate-950 border-2 border-amber-500 border-dashed'
                              : ''
                          }
                        >
                          {activeRightB}
                        </span>
                      </p>
                      {(balanceStage === 'fix' || balanceStage === 'solved') && (
                        <p
                          className={`text-sm font-bold mt-1 tabular-nums ${
                            currentlyBalanced ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          Total = {rightTotal}
                        </p>
                      )}
                    </div>
                    <div className="w-2 h-5 bg-slate-400" />
                  </div>
                </div>

                <div className="h-3.5 w-full rounded-full bg-slate-700 shadow-xs" />
              </div>

              <div className="flex flex-col items-center -mt-1">
                <div className="w-0 h-0 border-l-[24px] border-l-transparent border-r-[24px] border-r-transparent border-b-[34px] border-b-slate-700" />
                <div className="w-36 h-3 rounded-full bg-slate-800" />
              </div>
            </div>

            <p className="text-sm font-semibold text-slate-600 mt-4">
              {balanceStage === 'solved'
                ? 'Balanced! Both sides have the exact same value.'
                : balanceStage === 'fix'
                  ? 'Tap a replacement number below to balance the right side!'
                  : 'Remember: "=" means "the exact same value on both sides."'}
            </p>
          </div>

          {balanceStage === 'decide' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={!pauseReady}
                onClick={() => handleBalanceDecision(true)}
                className={`min-h-[64px] px-6 py-4 rounded-2xl font-display text-xl font-bold border-2 transition-all active:scale-[0.98] ${
                  !pauseReady
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-50 border-emerald-400 text-emerald-950 hover:bg-emerald-100'
                }`}
              >
                True (Balanced)
              </button>
              <button
                type="button"
                disabled={!pauseReady}
                onClick={() => handleBalanceDecision(false)}
                className={`min-h-[64px] px-6 py-4 rounded-2xl font-display text-xl font-bold border-2 transition-all active:scale-[0.98] ${
                  !pauseReady
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100'
                }`}
              >
                False (Not Equal)
              </button>
            </div>
          )}

          {balanceStage === 'fix' && puzzle.fixChoices && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display font-bold text-lg text-slate-900">
                  Fix it! Replace <span className="text-amber-700">{puzzle.rightB}</span> so both sides equal{' '}
                  <span className="text-blue-700 tabular-nums">{leftTotal}</span>:
                </p>
                <ReadAloudButton
                  text={`Fix the scale! Pick the number tile to replace ${puzzle.rightB} so the right side equals ${leftTotal}.`}
                  label="Read Hint"
                  size="sm"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {puzzle.fixChoices.map((tile) => (
                  <button
                    key={tile}
                    type="button"
                    onClick={() => handlePickFixTile(tile)}
                    className="min-h-[64px] rounded-2xl bg-amber-50 border-2 border-amber-400 text-slate-950 font-display text-3xl font-extrabold tabular-nums hover:bg-amber-200 active:scale-[0.97] transition-all"
                  >
                    {tile}
                  </button>
                ))}
              </div>
            </div>
          )}

          {balanceFeedback && (
            <div
              className={`rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                balanceStage === 'solved'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : balanceStage === 'fix'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    balanceStage === 'solved'
                      ? 'text-emerald-600'
                      : balanceStage === 'fix'
                        ? 'text-amber-600'
                        : 'text-rose-600'
                  }`}
                  aria-hidden="true"
                />
                <p className="text-base sm:text-lg font-semibold">{balanceFeedback}</p>
              </div>
              {balanceStage === 'solved' && (
                <button
                  type="button"
                  onClick={handleNextBalance}
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Next Scale Puzzle</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
