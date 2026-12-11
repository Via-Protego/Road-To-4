import { ArrowRight, Award, Flame, Settings, Sparkles, Star, Sticker } from 'lucide-react';
import { AppTab, INITIAL_SKILLS, RubricLevel } from '../data/curriculum';
import { ReadAloudButton } from './ReadAloudButton';

interface HomeHubProps {
  stars: number;
  currentStreak: number;
  unlockedStickerCount: number;
  totalStickerCount: number;
  skillLevels: Record<string, RubricLevel>;
  sessionMinutes: 10 | 15;
  onNavigate: (tab: AppTab, activity?: string) => void;
  onOpenParentSetup: () => void;
  onOpenSetupTips: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_road_to_4s_1797020248021.jpg';

const LEVEL_META: Record<RubricLevel, { label: string; short: string; badgeClass: string }> = {
  2: {
    label: 'Level 2 · Practicing',
    short: 'Level 2',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  3: {
    label: 'Level 3 · Proficient',
    short: 'Level 3',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  4: {
    label: 'Level 4 · Exemplary Master',
    short: 'Level 4',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
  },
};

export function HomeHub({
  stars,
  currentStreak,
  unlockedStickerCount,
  totalStickerCount,
  skillLevels,
  sessionMinutes,
  onNavigate,
  onOpenParentSetup,
  onOpenSetupTips,
}: HomeHubProps) {
  const strengths = INITIAL_SKILLS.filter((s) => s.category === 'strength');
  const missions = INITIAL_SKILLS.filter((s) => s.category === 'mission');

  const masteredCount = INITIAL_SKILLS.filter((s) => (skillLevels[s.id] ?? s.defaultLevel) === 4).length;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Banner Split */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-blue-700">
                  1st Grade Learning Path · {sessionMinutes}-Minute Daily Session
                </p>
                <ReadAloudButton
                  text={`Welcome to Road to 4s! You have earned ${stars} stars and have a ${currentStreak} day streak. Pick a priority mission below to climb from Level 2 to Level 4!`}
                  label="Read Welcome"
                  size="sm"
                />
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-slate-900 tracking-tight leading-tight">
                Step by Step on the Road to 4s
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Celebrate your Level 4 gold superpowers and practice today’s math, reading, and calm habit missions to unlock new stars and stickers.
              </p>

              {/* Clean unboxed stats line */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 text-slate-800">
                <div className="inline-flex items-center gap-2">
                  <Star className="w-6 h-6 text-amber-500 fill-amber-400" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold tabular-nums">{stars}</span>
                  <span className="text-sm font-medium text-slate-600">Stars Earned</span>
                </div>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
                <div className="inline-flex items-center gap-2">
                  <Flame className="w-6 h-6 text-orange-500 fill-orange-400" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold tabular-nums">{currentStreak}</span>
                  <span className="text-sm font-medium text-slate-600">
                    {currentStreak === 1 ? 'Day Streak' : 'Day Streak'}
                  </span>
                </div>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
                <div className="inline-flex items-center gap-2">
                  <Award className="w-6 h-6 text-amber-600" aria-hidden="true" />
                  <span className="font-display text-2xl font-extrabold tabular-nums">
                    {masteredCount}/{INITIAL_SKILLS.length}
                  </span>
                  <span className="text-sm font-medium text-slate-600">Level 4 Badges</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('math', 'missing')}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-blue-600 text-white font-semibold text-base hover:bg-blue-700 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap shadow-sm"
              >
                <span>Start Today’s Math Mission</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('stickers')}
                className="min-h-[52px] px-5 py-3 rounded-2xl bg-amber-50 text-amber-950 border border-amber-300 font-semibold text-base hover:bg-amber-100 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Sticker className="w-5 h-5 text-amber-600" aria-hidden="true" />
                <span>Sticker Book ({unlockedStickerCount}/{totalStickerCount})</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px] lg:min-h-full bg-gradient-to-br from-sky-100 via-emerald-50 to-amber-100">
            <img
              src={HERO_IMAGE}
              alt="Sunlit stepping-stone meadow path climbing toward four golden stars"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Rubric Scale Visual Legend */}
      <section aria-labelledby="rubric-guide-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="rubric-guide-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Your Skill Map: Level 2 to Level 4
            </h2>
            <p className="text-slate-600 text-base mt-0.5">
              Every practice session helps your brain grow up the stepping stones.
            </p>
          </div>
          <ReadAloudButton
            text="Your skill map shows three rubric levels. Level 2 means Practicing with help. Level 3 means Proficient, doing it accurately. Level 4 means Exemplary Master, explaining your thinking and teaching others!"
            label="Read Levels"
            size="sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              level: 2 as RubricLevel,
              title: 'Level 2 · Practicing',
              desc: 'Trying new strategies with visual clues and helpful hints.',
              numStyle: 'bg-sky-600 text-white',
              cardStyle: 'bg-white border-slate-200',
            },
            {
              level: 3 as RubricLevel,
              title: 'Level 3 · Proficient',
              desc: 'Solving accurately and steadily on your own.',
              numStyle: 'bg-emerald-600 text-white',
              cardStyle: 'bg-white border-slate-200',
            },
            {
              level: 4 as RubricLevel,
              title: 'Level 4 · Exemplary Master',
              desc: 'Shining bright, explaining your strategy, and staying calm!',
              numStyle: 'bg-amber-500 text-slate-950',
              cardStyle: 'bg-amber-50/70 border-amber-300',
            },
          ].map((tier) => (
            <div
              key={tier.level}
              className={`rounded-2xl border p-5 flex items-start gap-4 ${tier.cardStyle}`}
            >
              <div
                className={`w-12 h-12 rounded-2xl font-display text-2xl font-extrabold flex items-center justify-center shrink-0 tabular-nums ${tier.numStyle}`}
              >
                {tier.level}
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">{tier.title}</h3>
                <p className="text-sm sm:text-base text-slate-600 mt-1 leading-relaxed">{tier.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority Level-Up Missions */}
      <section aria-labelledby="priority-missions-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="priority-missions-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Priority Level-Up Missions
            </h2>
            <p className="text-slate-600 text-base mt-0.5">
              Tap any mission below to practice, earn stars, and climb to Level 4!
            </p>
          </div>
          <ReadAloudButton
            text="Priority Level-Up Missions. Choose Unknowns in Addition and Subtraction, Equal Sign Balance, Consonant Blends and Sentence Expansion, or Daily Habits and Prayer Check-In."
            label="Read Missions"
            size="sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {missions.map((mission) => {
            const level = skillLevels[mission.id] ?? mission.defaultLevel;
            const meta = LEVEL_META[level];
            return (
              <div
                key={mission.id}
                className="rounded-3xl bg-white border border-slate-200/90 p-6 flex flex-col justify-between gap-5 shadow-sm hover:border-blue-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">
                        {meta.label}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                        {mission.title}
                      </h3>
                    </div>
                    <div
                      aria-label={`Current rubric level ${level}`}
                      className={`w-12 h-12 rounded-2xl border font-display text-2xl font-extrabold flex items-center justify-center shrink-0 tabular-nums ${meta.badgeClass}`}
                    >
                      {level}
                    </div>
                  </div>

                  <p className="text-base text-slate-600 leading-relaxed">{mission.summary}</p>

                  {/* Visual 2 -> 3 -> 4 Stepping Progress */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                      <span>Level 2</span>
                      <span>Level 3</span>
                      <span>Level 4 Goal</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {([2, 3, 4] as RubricLevel[]).map((step) => (
                        <div
                          key={step}
                          className={`h-2.5 rounded-full transition-colors ${
                            level >= step
                              ? step === 4
                                ? 'bg-amber-500'
                                : step === 3
                                  ? 'bg-emerald-500'
                                  : 'bg-sky-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <ReadAloudButton
                    text={`${mission.title}. Currently at ${meta.label}. ${mission.summary}`}
                    label="Listen"
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => onNavigate(mission.targetTab || 'math', mission.targetActivity)}
                    className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Practice Now</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mastered Strengths — Gold "4" Badges */}
      <section aria-labelledby="mastered-strengths-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="mastered-strengths-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Mastered Strengths · Gold 4 Badges
            </h2>
            <p className="text-slate-600 text-base mt-0.5">
              Superpowers you already rock! Tap the speaker to hear your celebration list.
            </p>
          </div>
          <ReadAloudButton
            text={`Way to go! You have gold Level 4 badges in ${strengths.map((s) => s.title).join(', ')}.`}
            label="Celebrate Strengths"
            size="sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {strengths.map((skill) => {
            const level = skillLevels[skill.id] ?? 4;
            return (
              <div
                key={skill.id}
                className="rounded-2xl bg-white border border-amber-200/90 p-5 flex items-start gap-4 shadow-xs"
              >
                <div
                  className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 font-display text-2xl font-extrabold flex items-center justify-center shrink-0 shadow-xs tabular-nums"
                  aria-label={`Level ${level} Gold Badge`}
                >
                  {level}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                    <span>Gold Level {level} Master</span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900 mt-0.5 leading-snug">
                    {skill.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{skill.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiet Grown-Up Controls Strip */}
      <section className="rounded-2xl bg-slate-100/80 border border-slate-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-display font-bold text-slate-900 text-base">Grown-Up Tools & Home Screen Guide</p>
          <p className="text-sm text-slate-600">
            Update weekly spelling words, swap coaching videos, adjust skill levels, or view iPad/Android install tips.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSetupTips}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-white border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Setup Tips
          </button>
          <button
            type="button"
            onClick={onOpenParentSetup}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>Parent Setup</span>
          </button>
        </div>
      </section>
    </div>
  );
}
