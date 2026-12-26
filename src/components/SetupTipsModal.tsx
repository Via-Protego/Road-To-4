import { useState } from 'react';
import { X, Smartphone, Tablet, ClipboardCheck, Share, PlusSquare, Settings, Check } from 'lucide-react';
import { ReadAloudButton } from './ReadAloudButton';

interface SetupTipsModalProps {
  open: boolean;
  hideOnLaunch: boolean;
  onToggleHideOnLaunch: (hide: boolean) => void;
  onOpenParentSetup: () => void;
  onClose: () => void;
}

type GuideTab = 'ios' | 'android' | 'homework';

export function SetupTipsModal({
  open,
  hideOnLaunch,
  onToggleHideOnLaunch,
  onOpenParentSetup,
  onClose,
}: SetupTipsModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('ios');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const tabContentSpoken: Record<GuideTab, string> = {
    ios: 'Install on iPad or iPhone. Open Road to 4s in Safari. Tap the Share button, then tap Add to Home Screen. Name it Road to 4s and tap Add to launch it full-screen like a native app.',
    android: 'Install or use on Android. Open Road to 4s in Chrome on Android, tap the menu button, and choose Add to Home screen or Install app. You can also preview or install native builds over USB.',
    homework: 'Quick Homework and Video Setup. Open the Parent Setup drawer, paste weekly spelling words and blends, swap embedded YouTube coaching videos or record a 30 to 60 second parent voice tip, and pick a 10 to 15 minute daily session with Pause and Try Before You Tap.',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-tips-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div>
            <h2 id="setup-tips-title" className="text-xl sm:text-2xl font-bold text-slate-900">
              App & Homework Setup Tips
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Quick guide for home-screen install and weekly 1st-grade practice
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Setup Tips"
            className="min-h-[48px] min-w-[48px] rounded-2xl flex items-center justify-center text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Interactive Tabs */}
        <div className="px-6 pt-4 bg-white">
          <div
            role="tablist"
            aria-label="Setup guide sections"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ios'}
              onClick={() => setActiveTab('ios')}
              className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                activeTab === 'ios'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tablet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>iPad & iPhone</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'android'}
              onClick={() => setActiveTab('android')}
              className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                activeTab === 'android'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Android</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'homework'}
              onClick={() => setActiveTab('homework')}
              className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                activeTab === 'homework'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Homework & Video</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">
              {activeTab === 'ios' && 'Install on iPad / iPhone (Home Screen App)'}
              {activeTab === 'android' && 'Install / Use on Android'}
              {activeTab === 'homework' && 'Quick Homework & Video Setup Checklist'}
            </h3>
            <ReadAloudButton text={tabContentSpoken[activeTab]} label="Read Steps" size="sm" />
          </div>

          {activeTab === 'ios' && (
            <ol className="space-y-3">
              {[
                {
                  step: '1',
                  title: 'Open this app in Safari',
                  body: 'On your iPad or iPhone, launch Safari and open the Road to 4s link (Add to Home Screen works best in Safari).',
                },
                {
                  step: '2',
                  title: 'Tap the Share icon',
                  body: 'Tap the square-with-up-arrow Share icon in Safari’s top bar (iPad) or bottom bar (iPhone).',
                  icon: Share,
                },
                {
                  step: '3',
                  title: 'Tap “Add to Home Screen”',
                  body: 'Scroll down the share sheet and tap Add to Home Screen.',
                  icon: PlusSquare,
                },
                {
                  step: '4',
                  title: 'Name it “Road to 4s” and launch full-screen',
                  body: 'Keep the name as “Road to 4s” and tap Add. Tap the new Home Screen icon anytime to launch full-screen without browser bars!',
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                >
                  <span className="w-9 h-9 rounded-xl bg-blue-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div className="text-left">
                    <p className="font-bold text-slate-900 text-base">{item.title}</p>
                    <p className="text-slate-600 text-sm sm:text-base mt-0.5 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {activeTab === 'android' && (
            <ol className="space-y-3">
              {[
                {
                  step: '1',
                  title: 'Open Road to 4s in Google Chrome',
                  body: 'Visit the app link in Chrome on your Android tablet or phone.',
                },
                {
                  step: '2',
                  title: 'Tap the three-dot menu (⋮)',
                  body: 'In the top-right corner of Chrome, open the browser menu.',
                },
                {
                  step: '3',
                  title: 'Tap “Add to Home screen” or “Install app”',
                  body: 'Confirm the name “Road to 4s” so it pins right next to her other learning apps and opens cleanly full-screen.',
                },
                {
                  step: '4',
                  title: 'Using a Native Android Build (Optional)',
                  body: 'If you ever export or build a native Android project, preview it inside the Android Emulator or enable USB Debugging on your tablet to install directly over USB.',
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
                >
                  <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div className="text-left">
                    <p className="font-bold text-slate-900 text-base">{item.title}</p>
                    <p className="text-slate-600 text-sm sm:text-base mt-0.5 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {activeTab === 'homework' && (
            <div className="space-y-3">
              {[
                {
                  id: 'pin-drawer',
                  title: 'Open the PIN-Gated Parent Setup Drawer',
                  body: 'The first time, solve a grown-up math problem and choose a 4 to 6 digit PIN. After that, the PIN keeps settings kid-proof.',
                },
                {
                  id: 'spelling-list',
                  title: 'Paste Weekly Spelling Words & Blends',
                  body: 'Drop in this week’s consonant blends, digraphs, or silent-e words—they automatically split into interactive Tap-to-Blend sound tiles.',
                },
                {
                  id: 'video-voice',
                  title: 'Add or Swap Coaching Videos & 30–60s Voice Clips',
                  body: 'Paste any YouTube 1st-grade explainer URL or record a warm 30–60 second parent voice coaching clip right inside Parent Setup.',
                },
                {
                  id: 'session-pace',
                  title: 'Set 10–15 Minute Sessions + “Pause & Try Before You Tap”',
                  body: 'Short, calm daily sessions build lasting habits—especially with the Pause & Try warm-up prompt active on Math missions.',
                },
              ].map((item) => {
                const isChecked = !!checkedItems[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl border transition-colors min-h-[56px] ${
                      isChecked
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100/70'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border-2 transition-colors ${
                        isChecked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                    <div>
                      <p className={`font-bold text-base ${isChecked ? 'text-emerald-950 line-through' : 'text-slate-900'}`}>
                        {item.title}
                      </p>
                      <p className="text-slate-600 text-sm sm:text-base mt-0.5 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </button>
                );
              })}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenParentSetup();
                  }}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-slate-900 text-white font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Settings className="w-5 h-5" aria-hidden="true" />
                  <span>Open Parent Setup Drawer Now</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <label className="inline-flex items-center gap-3 cursor-pointer min-h-[48px] select-none">
            <input
              type="checkbox"
              checked={hideOnLaunch}
              onChange={(e) => onToggleHideOnLaunch(e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-sm font-medium text-slate-700">
              Don’t show again automatically
            </span>
          </label>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            Start Learning
          </button>
        </div>
      </div>
    </div>
  );
}
