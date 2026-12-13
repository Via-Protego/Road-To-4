import { useEffect, useState, useCallback } from 'react';
import {
  BalancePuzzle,
  DAILY_HABITS,
  DecodableStory,
  DEFAULT_MATH_VIDEO_URL,
  DEFAULT_SPELLING_WORDS,
  INITIAL_SKILLS,
  MissingNumberProblem,
  RubricLevel,
} from '../data/curriculum';
import { PlacedSticker } from '../data/stickers';

export interface AppState {
  /** Lifetime total stars earned (celebrated on Home Hub) */
  stars: number;
  /** Spendable Star Bank balance for the Sticker Reward Shop */
  spendableStars: number;
  skillLevels: Record<string, RubricLevel>;
  spellingWords: string[];
  mathVideoUrl: string;
  parentVoiceTipText: string;
  parentVoiceAudioDataUrl: string | null;
  sessionMinutes: 10 | 15;
  pauseBeforeTapEnabled: boolean;
  hideSetupTipsOnLaunch: boolean;
  /** Parent AI feature controls */
  aiFeaturesEnabled: boolean;
  aiIllustrationsEnabled: boolean;
  /** AI-generated stories & fresh math sets saved locally */
  customStories: Array<DecodableStory & { isAiGenerated?: boolean }>;
  customMissingProblems: MissingNumberProblem[];
  customBalancePuzzles: BalancePuzzle[];
  /** Map of YYYY-MM-DD -> array of completed habit IDs */
  habitsByDate: Record<string, string[]>;
  /** Dates (YYYY-MM-DD) where a daily mission or full habit check-in was completed */
  completedMissionDates: string[];
  /** Highest consecutive-day streak ever achieved */
  bestStreak: number;
  /** Progress counters for auto-celebrating skill level-ups */
  mathMissingSolved: number;
  mathBalanceSolved: number;
  readingTasksCompleted: number;
  calmResetsCompleted: number;
  /** Last milestone day number celebrated */
  celebratedMilestones: number[];
  /** Sticker Book & Shop state */
  unlockedStickers: string[];
  placedStickers: PlacedSticker[];
  activeStickerSceneId: string;
}

const STORAGE_KEY = 'road_to_4s_state_v1';

export function getTodayKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateCurrentStreak(completedDates: string[]): number {
  const uniqueSet = new Set(completedDates);
  const today = getTodayKey(0);
  const yesterday = getTodayKey(-1);

  if (!uniqueSet.has(today) && !uniqueSet.has(yesterday)) {
    return 0;
  }

  let streak = 0;
  let offset = uniqueSet.has(today) ? 0 : -1;
  while (uniqueSet.has(getTodayKey(offset))) {
    streak += 1;
    offset -= 1;
    if (streak > 365) break;
  }
  return streak;
}

function syncStarAndStreakStickers(state: AppState): AppState {
  const unlocked = new Set(state.unlockedStickers);
  const streak = calculateCurrentStreak(state.completedMissionDates);
  if (streak >= 3) unlocked.add('streak-flame');
  if (state.stars >= 20) unlocked.add('rainbow-crown');
  if (state.stars >= 30) unlocked.add('seashell-gem');
  if (unlocked.size === state.unlockedStickers.length) return state;
  return { ...state, unlockedStickers: Array.from(unlocked) };
}

function buildDefaultState(): AppState {
  const skillLevels: Record<string, RubricLevel> = {};
  for (const s of INITIAL_SKILLS) {
    skillLevels[s.id] = s.defaultLevel;
  }
  const starterDates = [getTodayKey(-2), getTodayKey(-1)];

  return {
    stars: 12,
    spendableStars: 12,
    skillLevels,
    spellingWords: [...DEFAULT_SPELLING_WORDS],
    mathVideoUrl: DEFAULT_MATH_VIDEO_URL,
    parentVoiceTipText:
      'Take a deep breath, look at both sides of the equal sign, and try your strategy before tapping!',
    parentVoiceAudioDataUrl: null,
    sessionMinutes: 10,
    pauseBeforeTapEnabled: true,
    hideSetupTipsOnLaunch: false,
    aiFeaturesEnabled: true,
    aiIllustrationsEnabled: true,
    customStories: [],
    customMissingProblems: [],
    customBalancePuzzles: [],
    habitsByDate: {},
    completedMissionDates: starterDates,
    bestStreak: 2,
    mathMissingSolved: 0,
    mathBalanceSolved: 0,
    readingTasksCompleted: 0,
    calmResetsCompleted: 0,
    celebratedMilestones: [],
    unlockedStickers: ['golden-four', 'happy-star', 'calm-cloud'],
    placedStickers: [
      {
        instanceId: 'starter-1',
        stickerId: 'golden-four',
        sceneId: 'meadow',
        x: 68,
        y: 26,
        scale: 1,
        rotation: -6,
      },
    ],
    activeStickerSceneId: 'meadow',
  };
}

function loadInitialState(): AppState {
  const fallback = buildDefaultState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...fallback,
      ...parsed,
      spendableStars:
        typeof parsed.spendableStars === 'number'
          ? parsed.spendableStars
          : typeof parsed.stars === 'number'
            ? parsed.stars
            : fallback.spendableStars,
      skillLevels: {
        ...fallback.skillLevels,
        ...(parsed.skillLevels || {}),
      },
      spellingWords:
        Array.isArray(parsed.spellingWords) && parsed.spellingWords.length > 0
          ? parsed.spellingWords
          : fallback.spellingWords,
      customStories: Array.isArray(parsed.customStories) ? parsed.customStories : [],
      customMissingProblems: Array.isArray(parsed.customMissingProblems)
        ? parsed.customMissingProblems
        : [],
      customBalancePuzzles: Array.isArray(parsed.customBalancePuzzles)
        ? parsed.customBalancePuzzles
        : [],
      habitsByDate:
        parsed.habitsByDate && typeof parsed.habitsByDate === 'object' ? parsed.habitsByDate : {},
      completedMissionDates: Array.isArray(parsed.completedMissionDates)
        ? parsed.completedMissionDates
        : fallback.completedMissionDates,
      celebratedMilestones: Array.isArray(parsed.celebratedMilestones)
        ? parsed.celebratedMilestones
        : [],
      unlockedStickers:
        Array.isArray(parsed.unlockedStickers) && parsed.unlockedStickers.length > 0
          ? parsed.unlockedStickers
          : fallback.unlockedStickers,
      placedStickers: Array.isArray(parsed.placedStickers)
        ? parsed.placedStickers
        : fallback.placedStickers,
      activeStickerSceneId: parsed.activeStickerSceneId || fallback.activeStickerSceneId,
    };
  } catch {
    return fallback;
  }
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // If base64 AI story images exceed browser storage quota, save stories with fallback art paths so all progress still saves safely
      try {
        const compactState: AppState = {
          ...state,
          customStories: state.customStories.map((st) => ({
            ...st,
            imagePath: st.imagePath.startsWith('data:')
              ? '/src/assets/images/hero_road_to_4s_1797020248021.jpg'
              : st.imagePath,
          })),
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compactState));
      } catch {
        // Ignore private browsing quota errors
      }
    }
  }, [state]);

  const markTodayMissionComplete = useCallback((prev: AppState): AppState => {
    const today = getTodayKey(0);
    if (prev.completedMissionDates.includes(today)) {
      return syncStarAndStreakStickers(prev);
    }
    const nextDates = [...prev.completedMissionDates, today];
    const nextStreak = calculateCurrentStreak(nextDates);
    return syncStarAndStreakStickers({
      ...prev,
      completedMissionDates: nextDates,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
    });
  }, []);

  const unlockStickerById = useCallback((prev: AppState, stickerId: string): AppState => {
    if (prev.unlockedStickers.includes(stickerId)) return prev;
    return { ...prev, unlockedStickers: [...prev.unlockedStickers, stickerId] };
  }, []);

  const addStars = useCallback((amount: number) => {
    setState((prev) =>
      syncStarAndStreakStickers({
        ...prev,
        stars: prev.stars + amount,
        spendableStars: prev.spendableStars + amount,
      })
    );
  }, []);

  const buySticker = useCallback((stickerId: string, cost: number): boolean => {
    if (state.unlockedStickers.includes(stickerId)) return false;
    if (state.spendableStars < cost) return false;
    setState((prev) => {
      if (prev.unlockedStickers.includes(stickerId) || prev.spendableStars < cost) {
        return prev;
      }
      return {
        ...prev,
        spendableStars: prev.spendableStars - cost,
        unlockedStickers: [...prev.unlockedStickers, stickerId],
      };
    });
    return true;
  }, [state.spendableStars, state.unlockedStickers]);

  const recordMathMissingSolved = useCallback(() => {
    setState((prev) => {
      const nextCount = prev.mathMissingSolved + 1;
      const nextLevels = { ...prev.skillLevels };
      if (nextCount >= 6 && nextLevels['math-unknowns'] < 4) nextLevels['math-unknowns'] = 4;
      else if (nextCount >= 3 && nextLevels['math-unknowns'] < 3) nextLevels['math-unknowns'] = 3;
      const withSticker = unlockStickerById(prev, 'number-rocket');
      return markTodayMissionComplete({
        ...withSticker,
        stars: withSticker.stars + 2,
        spendableStars: withSticker.spendableStars + 2,
        mathMissingSolved: nextCount,
        skillLevels: nextLevels,
      });
    });
  }, [markTodayMissionComplete, unlockStickerById]);

  const recordMathBalanceSolved = useCallback(() => {
    setState((prev) => {
      const nextCount = prev.mathBalanceSolved + 1;
      const nextLevels = { ...prev.skillLevels };
      if (nextCount >= 5 && nextLevels['math-balance'] < 4) nextLevels['math-balance'] = 4;
      else if (nextCount >= 2 && nextLevels['math-balance'] < 3) nextLevels['math-balance'] = 3;
      const withSticker = unlockStickerById(prev, 'balance-owl');
      return markTodayMissionComplete({
        ...withSticker,
        stars: withSticker.stars + 2,
        spendableStars: withSticker.spendableStars + 2,
        mathBalanceSolved: nextCount,
        skillLevels: nextLevels,
      });
    });
  }, [markTodayMissionComplete, unlockStickerById]);

  const recordReadingTaskCompleted = useCallback(
    (kind?: 'blends' | 'sentences' | 'stories') => {
      setState((prev) => {
        const nextCount = prev.readingTasksCompleted + 1;
        const nextLevels = { ...prev.skillLevels };
        if (nextCount >= 4 && nextLevels['reading-blends'] < 4) nextLevels['reading-blends'] = 4;
        let next = prev;
        if (kind === 'blends') next = unlockStickerById(next, 'pond-frog');
        if (kind === 'sentences') next = unlockStickerById(next, 'magic-pencil');
        if (kind === 'stories') next = unlockStickerById(next, 'story-bookworm');
        return markTodayMissionComplete({
          ...next,
          stars: next.stars + 2,
          spendableStars: next.spendableStars + 2,
          readingTasksCompleted: nextCount,
          skillLevels: nextLevels,
        });
      });
    },
    [markTodayMissionComplete, unlockStickerById]
  );

  const toggleHabitToday = useCallback(
    (habitId: string): { allDoneNow: boolean; unlockedTodayStreak: boolean; newStreak: number } => {
      const today = getTodayKey(0);
      const currentTodayBefore = state.habitsByDate[today] || [];
      const existsBefore = currentTodayBefore.includes(habitId);
      const updatedCountBefore = existsBefore
        ? currentTodayBefore.length - 1
        : currentTodayBefore.length + 1;
      const allDoneNowEstimate = updatedCountBefore === DAILY_HABITS.length;
      const alreadyCompletedToday = state.completedMissionDates.includes(today);
      const estimatedDates =
        allDoneNowEstimate && !alreadyCompletedToday
          ? [...state.completedMissionDates, today]
          : state.completedMissionDates;
      const estimatedStreak = calculateCurrentStreak(estimatedDates);

      setState((prev) => {
        const currentToday = prev.habitsByDate[today] || [];
        const exists = currentToday.includes(habitId);
        const updatedToday = exists
          ? currentToday.filter((id) => id !== habitId)
          : [...currentToday, habitId];

        const allDoneNow = updatedToday.length === DAILY_HABITS.length;
        const alreadyDoneToday = prev.completedMissionDates.includes(today);
        const starDelta = exists ? -1 : 1;

        let nextState: AppState = {
          ...prev,
          stars: Math.max(0, prev.stars + starDelta),
          spendableStars: Math.max(0, prev.spendableStars + starDelta),
          habitsByDate: {
            ...prev.habitsByDate,
            [today]: updatedToday,
          },
        };

        if (updatedToday.length >= 2) {
          nextState = unlockStickerById(nextState, 'sunny-heart');
        }

        if (allDoneNow) {
          const nextLevels = { ...nextState.skillLevels };
          if (nextLevels['daily-habits'] < 3) nextLevels['daily-habits'] = 3;
          const bonus = !alreadyDoneToday ? 3 : 0;
          nextState = markTodayMissionComplete({
            ...nextState,
            skillLevels: nextLevels,
            stars: nextState.stars + bonus,
            spendableStars: nextState.spendableStars + bonus,
          });
          const newStreak = calculateCurrentStreak(nextState.completedMissionDates);
          if (newStreak >= 3 && nextState.skillLevels['daily-habits'] < 4) {
            nextState.skillLevels = { ...nextState.skillLevels, 'daily-habits': 4 };
          }
        }
        return syncStarAndStreakStickers(nextState);
      });

      return {
        allDoneNow: allDoneNowEstimate,
        unlockedTodayStreak: allDoneNowEstimate && !alreadyCompletedToday,
        newStreak: estimatedStreak,
      };
    },
    [markTodayMissionComplete, state.completedMissionDates, state.habitsByDate, unlockStickerById]
  );

  const recordCalmReset = useCallback(() => {
    setState((prev) => {
      const next = unlockStickerById(prev, 'calm-cloud');
      return syncStarAndStreakStickers({
        ...next,
        stars: next.stars + 1,
        spendableStars: next.spendableStars + 1,
        calmResetsCompleted: next.calmResetsCompleted + 1,
      });
    });
  }, [unlockStickerById]);

  const setSkillLevel = useCallback((skillId: string, level: RubricLevel) => {
    setState((prev) => ({
      ...prev,
      skillLevels: {
        ...prev.skillLevels,
        [skillId]: level,
      },
    }));
  }, []);

  const setSpellingWords = useCallback((words: string[]) => {
    const cleaned = words
      .map((w) => w.trim().toLowerCase().replace(/[^a-z]/g, ''))
      .filter((w) => w.length >= 2);
    if (cleaned.length === 0) return;
    setState((prev) => ({
      ...prev,
      spellingWords: Array.from(new Set(cleaned)),
    }));
  }, []);

  const setMathVideoUrl = useCallback((url: string) => {
    setState((prev) => ({ ...prev, mathVideoUrl: url.trim() || DEFAULT_MATH_VIDEO_URL }));
  }, []);

  const setParentVoiceTip = useCallback((text: string, audioDataUrl?: string | null) => {
    setState((prev) => ({
      ...prev,
      parentVoiceTipText: text,
      parentVoiceAudioDataUrl: audioDataUrl === undefined ? prev.parentVoiceAudioDataUrl : audioDataUrl,
    }));
  }, []);

  const setSessionSettings = useCallback((minutes: 10 | 15, pauseBeforeTap: boolean) => {
    setState((prev) => ({
      ...prev,
      sessionMinutes: minutes,
      pauseBeforeTapEnabled: pauseBeforeTap,
    }));
  }, []);

  const setAiSettings = useCallback((aiFeaturesEnabled: boolean, aiIllustrationsEnabled: boolean) => {
    setState((prev) => ({
      ...prev,
      aiFeaturesEnabled,
      aiIllustrationsEnabled,
    }));
  }, []);

  const addCustomStory = useCallback((story: DecodableStory & { isAiGenerated?: boolean }) => {
    setState((prev) => ({
      ...prev,
      customStories: [story, ...prev.customStories].slice(0, 3),
    }));
  }, []);

  const setCustomMissingProblems = useCallback((problems: MissingNumberProblem[]) => {
    setState((prev) => ({ ...prev, customMissingProblems: problems }));
  }, []);

  const setCustomBalancePuzzles = useCallback((puzzles: BalancePuzzle[]) => {
    setState((prev) => ({ ...prev, customBalancePuzzles: puzzles }));
  }, []);

  const setHideSetupTipsOnLaunch = useCallback((hide: boolean) => {
    setState((prev) => ({ ...prev, hideSetupTipsOnLaunch: hide }));
  }, []);

  const adjustStreakDays = useCallback((targetStreakDays: number) => {
    const safeDays = Math.max(0, Math.min(30, Math.floor(targetStreakDays)));
    setState((prev) => {
      const dates: string[] = [];
      for (let i = safeDays - 1; i >= 0; i -= 1) {
        dates.push(getTodayKey(-i));
      }
      return syncStarAndStreakStickers({
        ...prev,
        completedMissionDates: dates,
        bestStreak: Math.max(prev.bestStreak, safeDays),
      });
    });
  }, []);

  const setActiveStickerScene = useCallback((sceneId: string) => {
    setState((prev) => ({ ...prev, activeStickerSceneId: sceneId }));
  }, []);

  const addPlacedSticker = useCallback((sticker: PlacedSticker) => {
    setState((prev) => ({
      ...prev,
      placedStickers: [...prev.placedStickers, sticker],
    }));
  }, []);

  const updatePlacedSticker = useCallback(
    (instanceId: string, patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'scale' | 'rotation'>>) => {
      setState((prev) => ({
        ...prev,
        placedStickers: prev.placedStickers.map((item) =>
          item.instanceId === instanceId ? { ...item, ...patch } : item
        ),
      }));
    },
    []
  );

  const removePlacedSticker = useCallback((instanceId: string) => {
    setState((prev) => ({
      ...prev,
      placedStickers: prev.placedStickers.filter((item) => item.instanceId !== instanceId),
    }));
  }, []);

  const clearSceneStickers = useCallback((sceneId: string) => {
    setState((prev) => ({
      ...prev,
      placedStickers: prev.placedStickers.filter((item) => item.sceneId !== sceneId),
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = buildDefaultState();
    fresh.hideSetupTipsOnLaunch = state.hideSetupTipsOnLaunch;
    fresh.aiFeaturesEnabled = state.aiFeaturesEnabled;
    fresh.aiIllustrationsEnabled = state.aiIllustrationsEnabled;
    setState(fresh);
  }, [state.hideSetupTipsOnLaunch, state.aiFeaturesEnabled, state.aiIllustrationsEnabled]);

  const currentStreak = calculateCurrentStreak(state.completedMissionDates);
  const todayCompletedHabits = state.habitsByDate[getTodayKey(0)] || [];
  const todayMissionDone = state.completedMissionDates.includes(getTodayKey(0));

  return {
    state,
    currentStreak,
    todayCompletedHabits,
    todayMissionDone,
    addStars,
    buySticker,
    recordMathMissingSolved,
    recordMathBalanceSolved,
    recordReadingTaskCompleted,
    toggleHabitToday,
    recordCalmReset,
    setSkillLevel,
    setSpellingWords,
    setMathVideoUrl,
    setParentVoiceTip,
    setSessionSettings,
    setAiSettings,
    addCustomStory,
    setCustomMissingProblems,
    setCustomBalancePuzzles,
    setHideSetupTipsOnLaunch,
    adjustStreakDays,
    setActiveStickerScene,
    addPlacedSticker,
    updatePlacedSticker,
    removePlacedSticker,
    clearSceneStickers,
    resetAllProgress,
  };
}
