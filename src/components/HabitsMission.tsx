import { useState, useMemo } from 'react';
import {
  Star,
  Flame,
  Trophy,
  Award,
  Sparkles,
  Check,
  Eye,
  EyeOff,
  Heart,
  PartyPopper,
  Lock,
} from 'lucide-react';
import {
  DAILY_HABITS,
  LORDS_PRAYER_LINES,
  STREAK_MILESTONES,
} from '../data/curriculum';
import { getTodayKey } from '../state/useAppStore';
import { ReadAloudButton } from './ReadAloudButton';
import { playMilestoneFanfare, playSuccessChime, playTapSound } from '../utils/sound';
import { speakText } from '../utils/speech';

interface HabitsMissionProps {
  todayCompletedHabits: string[];
  completedMissionDates: string[];
  currentStreak: number;
  bestStreak: number;
  onToggleHabit: (habitId: string) => { allDoneNow: boolean; unlockedTodayStreak: boolean; newStreak: number };
  onCelebrate: () => void;
}

export function HabitsMission({
  todayCompletedHabits,
  completedMissionDates,
  currentStreak,
  bestStreak,
  onToggleHabit,
  onCelebrate,
}: HabitsMissionProps) {
  // Interactive Lord's Prayer tap-to-reveal memory state
  const [revealedLines, setRevealedLines] = useState<Record<string, boolean>>({
    'lp-1': true,
    'lp-2': true,
  });
  const [streakBanner, setStreakBanner] = useState<string | null>(null);

  // Rolling 7-day calendar ending Today
  const lastSevenDays = useMemo(() => {
    const completedSet = new Set(completedMissionDates);
    return Array.from({ length: 7 }, (_, idx) => {
      const offset = idx - 6; // -6 .. 0
      const key = getTodayKey(offset);
      const dateObj = new Date();
      dateObj.setDate(dateObj.getDate() + offset);
      const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = dateObj.getDate();
      return {
        key,
        weekday,
        dayNum,
        isToday: offset === 0,
        completed: completedSet.has(key),
      };
    });
  }, [completedMissionDates]);

  const handleTapHabit = (habitId: string, encouragement: string) => {
    const wasChecked = todayCompletedHabits.includes(habitId);
    const result = onToggleHabit(habitId);

    if (!wasChecked) {
      if (result.allDoneNow) {
        playMilestoneFanfare();
        onCelebrate();
        const msg =
          result.newStreak >= 3
            ? `All 4 daily stars earned! You reached a ${result.newStreak}-day mission streak!`
            : `All 4 daily stars earned! You kept your ${result.newStreak}-day streak shining!`;
        setStreakBanner(msg);
        speakText(msg);
      } else {
        playSuccessChime();
        speakText(encouragement);
      }
    } else {
      playTapSound();
      setStreakBanner(null);
    }
  };

  const handleCelebrateBadge = (title: string, days: number) => {
    playMilestoneFanfare();
    onCelebrate();
    speakText(`Woohoo! You unlocked the ${title} badge for ${days} consecutive days!`);
  };

  const togglePrayerLine = (id: string, lineText: string) => {
    playTapSound();
    setRevealedLines((prev) => {
      const nextVisible = !prev[id];
      if (nextVisible) {
        speakText(lineText, { rate: 0.84 });
      }
      return { ...prev, [id]: nextVisible };
    });
  };

  const setAllPrayerLines = (visible: boolean) => {
    playTapSound();
    const next: Record<string, boolean> = {};
    for (const item of LORDS_PRAYER_LINES) {
      next[item.id] = visible;
    }
    setRevealedLines(next);
  };

  const nextMilestone = STREAK_MILESTONES.find((m) => currentStreak < m.days);
  const fullPrayerText = LORDS_PRAYER_LINES.map((l) => l.line).join(' ');

  return (
    <div className="space-y-8">
      {/* ================================================================= */}
      {/* DAILY STREAK TRACKER + MILESTONE BADGES                           */}
      {/* ================================================================= */}
      <section
        aria-labelledby="streak-tracker-heading"
        className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-400 text-slate-950 flex flex-col items-center justify-center shrink-0 shadow-xs">
              <Flame className="w-8 h-8 text-orange-700 fill-orange-500" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-orange-700">
                Consecutive Mission Days · Best Streak: {bestStreak} {bestStreak === 1 ? 'Day' : 'Days'}
              </p>
              <h2
                id="streak-tracker-heading"
                className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums"
              >
                {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'} in a Row!
              </h2>
              <p className="text-base text-slate-600 mt-1">
                {nextMilestone
                  ? `Only ${nextMilestone.days - currentStreak} more ${
                      nextMilestone.days - currentStreak === 1 ? 'day' : 'days'
                    } to unlock the ${nextMilestone.title} badge!`
                  : 'Incredible! You unlocked every single streak milestone badge!'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <ReadAloudButton
              text={`You have a ${currentStreak} day streak! ${
                nextMilestone
                  ? `Only ${nextMilestone.days - currentStreak} more days to unlock the ${nextMilestone.title} badge!`
                  : 'You unlocked every milestone badge!'
              }`}
              label="Read Streak"
              size="sm"
            />
            <button
              type="button"
              onClick={() => {
                playMilestoneFanfare();
                onCelebrate();
                speakText(`Awesome job! ${currentStreak} days strong on the Road to 4s!`);
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 active:scale-[0.97] transition-all inline-flex items-center gap-2 whitespace-nowrap shadow-xs"
            >
              <PartyPopper className="w-5 h-5" aria-hidden="true" />
              <span>Celebrate Streak!</span>
            </button>
          </div>
        </div>

        {/* 7-Day Rolling Visual Strip */}
        <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-1">
          {lastSevenDays.map((day) => (
            <div
              key={day.key}
              className={`rounded-2xl p-2.5 sm:p-3.5 border text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                day.completed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : day.isToday
                    ? 'bg-amber-50 border-amber-400 border-dashed text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <span className="text-xs font-bold">{day.isToday ? 'Today' : day.weekday}</span>
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm tabular-nums ${
                  day.completed
                    ? 'bg-emerald-600 text-white'
                    : day.isToday
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white border border-slate-200 text-slate-500'
                }`}
              >
                {day.completed ? <Check className="w-5 h-5" strokeWidth={3} /> : day.dayNum}
              </div>
              <span className="text-[11px] font-semibold hidden sm:inline">
                {day.completed ? 'Done!' : day.isToday ? 'Ready' : '—'}
              </span>
            </div>
          ))}
        </div>

        {streakBanner && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 flex items-center gap-3 text-emerald-950 font-semibold">
            <Sparkles className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>{streakBanner}</span>
          </div>
        )}

        {/* Milestone Badges Grid */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h3 className="font-display text-lg font-bold text-slate-900">Streak Milestone Badges</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {STREAK_MILESTONES.map((badge) => {
              const unlocked = currentStreak >= badge.days || bestStreak >= badge.days;
              const progressPct = Math.min(100, Math.round((Math.max(currentStreak, bestStreak) / badge.days) * 100));
              return (
                <button
                  key={badge.days}
                  type="button"
                  onClick={() =>
                    unlocked
                      ? handleCelebrateBadge(badge.title, badge.days)
                      : speakText(`Keep going! Complete ${badge.days} consecutive days to unlock ${badge.title}.`)
                  }
                  className={`text-left rounded-2xl p-4 border-2 transition-all min-h-[120px] flex flex-col justify-between gap-3 ${
                    unlocked
                      ? 'bg-amber-50/90 border-amber-400 hover:bg-amber-100/80 shadow-xs'
                      : 'bg-slate-50 border-slate-200 opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        unlocked ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {unlocked ? (
                        badge.days >= 14 ? (
                          <Trophy className="w-6 h-6" />
                        ) : (
                          <Award className="w-6 h-6" />
                        )
                      ) : (
                        <Lock className="w-5 h-5" />
                      )}
                    </div>
                    <span className="font-display font-extrabold text-sm tabular-nums text-slate-700">
                      {badge.days} Days
                    </span>
                  </div>
                  <div>
                    <p className="font-display font-bold text-base text-slate-900">{badge.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {unlocked ? 'Unlocked! Tap to celebrate' : badge.subtitle}
                    </p>
                  </div>
                  {!unlocked && (
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className="h-full bg-blue-500 rounded-full"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* DAILY STAR CHECK-IN CARDS                                         */}
      {/* ================================================================= */}
      <section aria-labelledby="daily-habits-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-blue-700 tabular-nums">
              Today’s Stars: {todayCompletedHabits.length} of {DAILY_HABITS.length} Completed
            </p>
            <h2 id="daily-habits-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Daily Star Check-In
            </h2>
          </div>
          <ReadAloudButton
            text="Tap each card when you finish your daily habit to earn a shining gold star and grow your streak!"
            label="Read Directions"
            size="sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DAILY_HABITS.map((habit) => {
            const done = todayCompletedHabits.includes(habit.id);
            return (
              <div
                key={habit.id}
                className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all ${
                  done
                    ? 'bg-emerald-50/70 border-emerald-400 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {habit.title}
                    </h3>
                    <p className="text-base text-slate-600 leading-relaxed">{habit.kidPrompt}</p>
                  </div>
                  <ReadAloudButton text={habit.spokenText} label="Listen" size="sm" />
                </div>

                <button
                  type="button"
                  onClick={() => handleTapHabit(habit.id, habit.encouragement)}
                  aria-pressed={done}
                  className={`w-full min-h-[54px] px-5 py-3 rounded-2xl font-display font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] ${
                    done
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-100 text-slate-900 hover:bg-amber-100 border border-slate-200'
                  }`}
                >
                  <Star
                    className={`w-6 h-6 shrink-0 ${done ? 'fill-amber-300 text-amber-300' : 'text-amber-500'}`}
                    aria-hidden="true"
                  />
                  <span>{done ? 'Star Earned! Great Job!' : 'Tap to Earn Today’s Star'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* INTERACTIVE LORD'S PRAYER TAP-TO-REVEAL HELPER                    */}
      {/* ================================================================= */}
      <section
        aria-labelledby="prayer-helper-heading"
        className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Heart className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-sky-700">Evening Prayer Practice · Tap to Reveal</p>
              <h2 id="prayer-helper-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                The Lord’s Prayer Memory Helper
              </h2>
              <p className="text-base text-slate-600 mt-0.5">
                Say each line from memory, then tap the card to reveal and check!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <ReadAloudButton text={fullPrayerText} label="Read Whole Prayer" variant="solid" />
            <button
              type="button"
              onClick={() => setAllPrayerLines(false)}
              className="min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <EyeOff className="w-4 h-4" />
              <span>Hide All (Practice)</span>
            </button>
            <button
              type="button"
              onClick={() => setAllPrayerLines(true)}
              className="min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Eye className="w-4 h-4" />
              <span>Show All</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {LORDS_PRAYER_LINES.map((item) => {
            const visible = !!revealedLines[item.id];
            return (
              <div
                key={item.id}
                className={`rounded-2xl border-2 p-4 flex items-center justify-between gap-3 transition-colors ${
                  visible
                    ? 'bg-sky-50/70 border-sky-200'
                    : 'bg-slate-50 border-slate-200 border-dashed'
                }`}
              >
                <button
                  type="button"
                  onClick={() => togglePrayerLine(item.id, item.line)}
                  className="flex-1 text-left min-h-[56px] flex flex-col justify-center"
                >
                  <span className="text-xs font-bold text-sky-800">{item.cue}</span>
                  {visible ? (
                    <span className="font-display font-bold text-lg sm:text-xl text-slate-900 mt-1 leading-snug">
                      {item.line}
                    </span>
                  ) : (
                    <span className="font-semibold text-base text-slate-500 mt-1">
                      Tap to reveal this line...
                    </span>
                  )}
                </button>
                <ReadAloudButton text={item.line} label="Hear" size="sm" />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
