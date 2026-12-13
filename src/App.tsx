import { useState, useCallback } from 'react';
import {
  Home,
  Calculator,
  BookOpen,
  Heart,
  Sticker,
  Wind,
  HelpCircle,
} from 'lucide-react';
import { AppTab } from './data/curriculum';
import { STICKER_CATALOG } from './data/stickers';
import { useAppStore } from './state/useAppStore';
import { HomeHub } from './components/HomeHub';
import { MathMission } from './components/MathMission';
import { ReadingMission } from './components/ReadingMission';
import { HabitsMission } from './components/HabitsMission';
import { StickerBook } from './components/StickerBook';
import { CalmResetModal } from './components/CalmResetModal';
import { SetupTipsModal } from './components/SetupTipsModal';
import { ParentSetupDrawer } from './components/ParentSetupDrawer';
import { CelebrationParticles } from './components/CelebrationParticles';
import { stopSpeaking } from './utils/speech';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home Hub', shortLabel: 'Home', icon: Home },
  { id: 'math', label: 'Math', shortLabel: 'Math', icon: Calculator },
  { id: 'reading', label: 'Reading', shortLabel: 'Reading', icon: BookOpen },
  { id: 'habits', label: 'Habits', shortLabel: 'Habits', icon: Heart },
  { id: 'stickers', label: 'Stickers', shortLabel: 'Stickers', icon: Sticker },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activityHint, setActivityHint] = useState<string | undefined>(undefined);
  const [calmOpen, setCalmOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [setupTipsOpen, setSetupTipsOpen] = useState(() => !store.state.hideSetupTipsOnLaunch);
  const [burstKey, setBurstKey] = useState(0);

  const triggerCelebration = useCallback(() => {
    setBurstKey((k) => k + 1);
  }, []);

  const handleNavigate = useCallback((tab: AppTab, activity?: string) => {
    stopSpeaking();
    setActiveTab(tab);
    setActivityHint(activity);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900 flex flex-col">
      <CelebrationParticles burstKey={burstKey} />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg px-1"
          >
            Road to <span className="text-blue-600">4s</span>
          </button>

          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-sm lg:text-base font-semibold text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSetupTipsOpen(true)}
              aria-label="Open Setup Tips"
              className="min-h-[44px] px-3 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Setup Tips</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setCalmOpen(true);
              }}
              className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-2xl bg-teal-600 text-white font-semibold text-sm hover:bg-teal-700 active:scale-[0.97] transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <Wind className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>10s Calm Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12">
        {activeTab === 'home' && (
          <HomeHub
            stars={store.state.stars}
            currentStreak={store.currentStreak}
            unlockedStickerCount={store.state.unlockedStickers.length}
            totalStickerCount={STICKER_CATALOG.length}
            skillLevels={store.state.skillLevels}
            sessionMinutes={store.state.sessionMinutes}
            onNavigate={handleNavigate}
            onOpenParentSetup={() => setParentOpen(true)}
            onOpenSetupTips={() => setSetupTipsOpen(true)}
          />
        )}

        {activeTab === 'math' && (
          <MathMission
            initialActivity={activityHint}
            mathVideoUrl={store.state.mathVideoUrl}
            parentVoiceTipText={store.state.parentVoiceTipText}
            parentVoiceAudioDataUrl={store.state.parentVoiceAudioDataUrl}
            pauseBeforeTapEnabled={store.state.pauseBeforeTapEnabled}
            aiFeaturesEnabled={store.state.aiFeaturesEnabled}
            customMissingProblems={store.state.customMissingProblems}
            customBalancePuzzles={store.state.customBalancePuzzles}
            onSaveCustomMissingProblems={store.setCustomMissingProblems}
            onSaveCustomBalancePuzzles={store.setCustomBalancePuzzles}
            onMissingSolved={store.recordMathMissingSolved}
            onBalanceSolved={store.recordMathBalanceSolved}
            onCelebrate={triggerCelebration}
          />
        )}

        {activeTab === 'reading' && (
          <ReadingMission
            initialActivity={activityHint}
            spellingWords={store.state.spellingWords}
            aiFeaturesEnabled={store.state.aiFeaturesEnabled}
            aiIllustrationsEnabled={store.state.aiIllustrationsEnabled}
            customStories={store.state.customStories}
            onAddCustomStory={store.addCustomStory}
            onCompleteTask={store.recordReadingTaskCompleted}
            onCelebrate={triggerCelebration}
          />
        )}

        {activeTab === 'habits' && (
          <HabitsMission
            todayCompletedHabits={store.todayCompletedHabits}
            completedMissionDates={store.state.completedMissionDates}
            currentStreak={store.currentStreak}
            bestStreak={store.state.bestStreak}
            onToggleHabit={store.toggleHabitToday}
            onCelebrate={triggerCelebration}
          />
        )}

        {activeTab === 'stickers' && (
          <StickerBook
            spendableStars={store.state.spendableStars}
            totalStars={store.state.stars}
            unlockedStickers={store.state.unlockedStickers}
            placedStickers={store.state.placedStickers}
            activeSceneId={store.state.activeStickerSceneId}
            onBuySticker={store.buySticker}
            onChangeScene={store.setActiveStickerScene}
            onAddPlacedSticker={store.addPlacedSticker}
            onUpdatePlacedSticker={store.updatePlacedSticker}
            onRemovePlacedSticker={store.removePlacedSticker}
            onClearScene={store.clearSceneStickers}
            onCelebrate={triggerCelebration}
          />
        )}
      </main>

      {/* Fixed Bottom Tab Bar for Mobile & Portrait Tablets */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  active ? 'text-blue-600 font-bold' : 'text-slate-500 font-medium hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} aria-hidden="true" />
                <span className="text-[11px] leading-tight whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      <CalmResetModal
        open={calmOpen}
        onClose={() => setCalmOpen(false)}
        onComplete={() => {
          store.recordCalmReset();
          triggerCelebration();
        }}
      />

      <SetupTipsModal
        open={setupTipsOpen}
        hideOnLaunch={store.state.hideSetupTipsOnLaunch}
        onToggleHideOnLaunch={store.setHideSetupTipsOnLaunch}
        onOpenParentSetup={() => setParentOpen(true)}
        onClose={() => setSetupTipsOpen(false)}
      />

      <ParentSetupDrawer
        open={parentOpen}
        state={store.state}
        currentStreak={store.currentStreak}
        onClose={() => setParentOpen(false)}
        onOpenSetupTips={() => setSetupTipsOpen(true)}
        onSaveSpellingWords={store.setSpellingWords}
        onSaveMathVideoUrl={store.setMathVideoUrl}
        onSaveParentVoiceTip={store.setParentVoiceTip}
        onSaveSessionSettings={store.setSessionSettings}
        onSaveAiSettings={store.setAiSettings}
        onSetSkillLevel={store.setSkillLevel}
        onAdjustStreakDays={store.adjustStreakDays}
        onResetAllProgress={store.resetAllProgress}
      />
    </div>
  );
}
