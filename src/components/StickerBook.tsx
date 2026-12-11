import { useState, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  Trash2,
  Lock,
  Sparkles,
  Image as ImageIcon,
  PlusCircle,
} from 'lucide-react';
import { PlacedSticker, STICKER_CATALOG, STICKER_SCENES } from '../data/stickers';
import { StickerArt } from './StickerArt';
import { ReadAloudButton } from './ReadAloudButton';
import { playSuccessChime, playTapSound } from '../utils/sound';
import { speakText } from '../utils/speech';

interface StickerBookProps {
  unlockedStickers: string[];
  placedStickers: PlacedSticker[];
  activeSceneId: string;
  onChangeScene: (sceneId: string) => void;
  onAddPlacedSticker: (sticker: PlacedSticker) => void;
  onUpdatePlacedSticker: (
    instanceId: string,
    patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'scale' | 'rotation'>>
  ) => void;
  onRemovePlacedSticker: (instanceId: string) => void;
  onClearScene: (sceneId: string) => void;
  onCelebrate: () => void;
}

export function StickerBook({
  unlockedStickers,
  placedStickers,
  activeSceneId,
  onChangeScene,
  onAddPlacedSticker,
  onUpdatePlacedSticker,
  onRemovePlacedSticker,
  onClearScene,
  onCelebrate,
}: StickerBookProps) {
  const [armedStickerId, setArmedStickerId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ instanceId: string; pointerId: number } | null>(null);

  const activeScene = STICKER_SCENES.find((s) => s.id === activeSceneId) || STICKER_SCENES[0];
  const sceneStickers = placedStickers.filter((p) => p.sceneId === activeScene.id);
  const selectedPlaced = sceneStickers.find((p) => p.instanceId === selectedInstanceId) || null;
  const armedDef = STICKER_CATALOG.find((s) => s.id === armedStickerId) || null;

  const getRelativePercent = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    const x = Math.max(7, Math.min(93, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(90, ((clientY - rect.top) / rect.height) * 100));
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  const handleSceneClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!armedStickerId) {
      setSelectedInstanceId(null);
      return;
    }
    const { x, y } = getRelativePercent(e.clientX, e.clientY);
    const newId = `stk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    onAddPlacedSticker({
      instanceId: newId,
      stickerId: armedStickerId,
      sceneId: activeScene.id,
      x,
      y,
      scale: 1,
      rotation: Math.floor(Math.random() * 16) - 8,
    });
    playSuccessChime();
    setSelectedInstanceId(newId);
    setArmedStickerId(null);
    if (armedDef) {
      speakText(`Placed ${armedDef.name}! Drag it anywhere you like.`);
    }
  };

  const handleStickerPointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    instanceId: string
  ) => {
    e.stopPropagation();
    setArmedStickerId(null);
    setSelectedInstanceId(instanceId);
    playTapSound();
    draggingRef.current = { instanceId, pointerId: e.pointerId };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture issues
    }
  };

  const handleStickerPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || draggingRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const { x, y } = getRelativePercent(e.clientX, e.clientY);
    onUpdatePlacedSticker(draggingRef.current.instanceId, { x, y });
  };

  const handleStickerPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingRef.current && draggingRef.current.pointerId === e.pointerId) {
      draggingRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleSelectTraySticker = (stickerId: string, unlocked: boolean, name: string, unlockRule: string) => {
    if (!unlocked) {
      playTapSound();
      speakText(`${name} is locked right now. To earn it: ${unlockRule}`);
      return;
    }
    playTapSound();
    setSelectedInstanceId(null);
    setArmedStickerId((cur) => (cur === stickerId ? null : stickerId));
    speakText(`${name} ready! Tap anywhere on your sticker book picture to place it!`);
  };

  const handleQuickPlaceCenter = () => {
    if (!armedStickerId) return;
    const newId = `stk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const offsetX = 35 + Math.floor(Math.random() * 30);
    const offsetY = 30 + Math.floor(Math.random() * 35);
    onAddPlacedSticker({
      instanceId: newId,
      stickerId: armedStickerId,
      sceneId: activeScene.id,
      x: offsetX,
      y: offsetY,
      scale: 1,
      rotation: 0,
    });
    playSuccessChime();
    onCelebrate();
    setSelectedInstanceId(newId);
    setArmedStickerId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Scene Picker */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-amber-700 tabular-nums">
              {unlockedStickers.length} of {STICKER_CATALOG.length} Stickers Collected · {sceneStickers.length} on This Page
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              My Interactive Sticker Book
            </h2>
            <p className="text-base text-slate-600 mt-0.5">
              Tap a sticker below, then tap anywhere on the scene to stick it down—or drag stickers to move them!
            </p>
          </div>
          <ReadAloudButton
            text={`Welcome to your Sticker Book! You have collected ${unlockedStickers.length} of ${STICKER_CATALOG.length} stickers. Tap a sticker from your tray, then tap anywhere on the picture to stick it down!`}
            label="Read Directions"
            size="sm"
          />
        </div>

        {/* Storybook Page Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 mr-1">
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Scene:</span>
          </span>
          {STICKER_SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                playTapSound();
                onChangeScene(scene.id);
                setSelectedInstanceId(null);
                setConfirmClear(false);
              }}
              className={`min-h-[48px] px-4 py-2 rounded-2xl font-display font-bold text-sm sm:text-base border transition-all whitespace-nowrap ${
                scene.id === activeScene.id
                  ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {scene.name}
            </button>
          ))}
        </div>

        {/* Interactive Sticker Canvas */}
        <div className="space-y-3">
          {armedDef && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                <p className="font-semibold text-amber-950 text-sm sm:text-base">
                  <strong>{armedDef.name}</strong> is ready! Tap anywhere on the picture below to stick it down.
                </p>
              </div>
              <button
                type="button"
                onClick={handleQuickPlaceCenter}
                className="min-h-[44px] px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm hover:bg-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Drop on Scene</span>
              </button>
            </div>
          )}

          <div
            ref={canvasRef}
            onClick={handleSceneClick}
            role="region"
            aria-label={`Interactive sticker scene: ${activeScene.name}`}
            className={`relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-3xl overflow-hidden border-3 bg-gradient-to-br from-sky-100 via-emerald-50 to-amber-100 select-none ${
              armedStickerId
                ? 'border-amber-400 cursor-crosshair ring-4 ring-amber-200/70'
                : 'border-slate-200'
            }`}
          >
            <img
              src={activeScene.imagePath}
              alt={activeScene.imageAlt}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-cover pointer-events-none select-none"
            />

            {/* Placed Draggable Stickers */}
            {sceneStickers.map((placed) => {
              const isSelected = placed.instanceId === selectedInstanceId;
              const def = STICKER_CATALOG.find((s) => s.id === placed.stickerId);
              return (
                <div
                  key={placed.instanceId}
                  role="button"
                  tabIndex={0}
                  aria-label={`${def?.name || 'Sticker'} placed on scene. Drag to move.`}
                  onPointerDown={(e) => handleStickerPointerDown(e, placed.instanceId)}
                  onPointerMove={handleStickerPointerMove}
                  onPointerUp={handleStickerPointerUp}
                  onPointerCancel={handleStickerPointerUp}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${placed.x}%`,
                    top: `${placed.y}%`,
                    transform: `translate(-50%, -50%) scale(${placed.scale}) rotate(${placed.rotation}deg)`,
                  }}
                  className={`absolute touch-none cursor-grab active:cursor-grabbing p-1 rounded-full transition-shadow ${
                    isSelected ? 'ring-4 ring-blue-500 bg-white/30 z-20' : 'z-10 hover:scale-105'
                  }`}
                >
                  <StickerArt stickerId={placed.stickerId} size={74} />
                </div>
              );
            })}

            {sceneStickers.length === 0 && !armedStickerId && (
              <div className="absolute inset-x-4 bottom-4 flex justify-center pointer-events-none">
                <div className="rounded-2xl bg-slate-900/75 text-white px-4 py-2 text-sm font-semibold backdrop-blur-xs">
                  Pick a sticker below and tap anywhere on this scene to decorate!
                </div>
              </div>
            )}
          </div>

          {/* Selected Sticker Manipulation Controls + Clear Scene */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {selectedPlaced ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onUpdatePlacedSticker(selectedPlaced.instanceId, {
                      scale: Math.min(1.6, Number((selectedPlaced.scale + 0.15).toFixed(2))),
                    });
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 font-semibold text-sm hover:bg-blue-100 inline-flex items-center gap-1.5"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>Bigger</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onUpdatePlacedSticker(selectedPlaced.instanceId, {
                      scale: Math.max(0.65, Number((selectedPlaced.scale - 0.15).toFixed(2))),
                    });
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 font-semibold text-sm hover:bg-blue-100 inline-flex items-center gap-1.5"
                >
                  <ZoomOut className="w-4 h-4" />
                  <span>Smaller</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onUpdatePlacedSticker(selectedPlaced.instanceId, {
                      rotation: selectedPlaced.rotation - 12,
                    });
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-slate-100 border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tilt Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onUpdatePlacedSticker(selectedPlaced.instanceId, {
                      rotation: selectedPlaced.rotation + 12,
                    });
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-slate-100 border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-200 inline-flex items-center gap-1.5"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Tilt Right</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onRemovePlacedSticker(selectedPlaced.instanceId);
                    setSelectedInstanceId(null);
                  }}
                  className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-sm hover:bg-rose-100 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Peel Off</span>
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Tip: Tap any placed sticker on the scene to resize, tilt, or peel it off!
              </p>
            )}

            {sceneStickers.length > 0 && (
              <div>
                {confirmClear ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound();
                        onClearScene(activeScene.id);
                        setSelectedInstanceId(null);
                        setConfirmClear(false);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700"
                    >
                      Yes, Clear This Page
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="min-h-[48px] px-4 py-2 rounded-2xl bg-white border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
                  >
                    Clear Page
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sticker Collection Showcase Grid */}
      <section aria-labelledby="sticker-tray-heading" className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 id="sticker-tray-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Your Sticker Collection Tray
            </h3>
            <p className="text-sm sm:text-base text-slate-600">
              Complete math, reading, calm reset, and daily habit missions to unlock all 12 vinyl stickers!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {STICKER_CATALOG.map((sticker) => {
            const unlocked = unlockedStickers.includes(sticker.id);
            const isArmed = armedStickerId === sticker.id;
            return (
              <button
                key={sticker.id}
                type="button"
                onClick={() =>
                  handleSelectTraySticker(sticker.id, unlocked, sticker.name, sticker.unlockRule)
                }
                className={`rounded-2xl p-4 border-2 flex flex-col items-center text-center gap-2.5 transition-all min-h-[156px] justify-between ${
                  isArmed
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-300 shadow-sm scale-[1.01]'
                    : unlocked
                      ? 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/40'
                      : 'bg-slate-50 border-slate-200/80 opacity-80'
                }`}
              >
                <div className="relative flex items-center justify-center pt-1">
                  <div className={unlocked ? '' : 'grayscale opacity-35'}>
                    <StickerArt stickerId={sticker.id} size={66} />
                  </div>
                  {!unlocked && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="w-9 h-9 rounded-full bg-slate-800/85 text-white flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </span>
                    </span>
                  )}
                </div>

                <div>
                  <p className="font-display font-bold text-base text-slate-900">{sticker.name}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                    {isArmed
                      ? 'Tap scene above to place!'
                      : unlocked
                        ? 'Tap to pick up & place'
                        : sticker.unlockRule}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
