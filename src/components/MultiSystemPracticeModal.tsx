import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ensureAudioContext,
  LookaheadScheduler,
  TIME_SIGNATURE_SPECS,
} from '../audio';
import {
  buildMultiMeasureSequence,
  RHYTHM_TREATISE_CATALOG,
  TREATISE_BOOKS,
  type TreatiseBookId,
} from '../data/rhythmTreatise';
import type { RhythmEvent, RhythmPattern, TimeSignature } from '../types';
import { RhythmNotation } from '../visualization';

interface MultiSystemPracticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBookId: TreatiseBookId;
  initialTimeSignature: TimeSignature;
  initialBpm: number;
  initialMetronomeEnabled: boolean;
}

interface SystemSlice {
  systemIndex: number;
  startBar: number;
  endBar: number;
  globalEventOffset: number;
  events: RhythmEvent[];
}

type PlaybackScope = 'all' | number;

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];

export function MultiSystemPracticeModal({
  isOpen,
  onClose,
  initialBookId,
  initialTimeSignature,
  initialBpm,
  initialMetronomeEnabled,
}: MultiSystemPracticeModalProps) {
  const [bookId, setBookId] = useState<TreatiseBookId>(initialBookId);
  const [timeSignature, setTimeSignature] =
    useState<TimeSignature>(initialTimeSignature);
  const [measuresPerSystem, setMeasuresPerSystem] = useState<number>(2);
  const [systemsCount, setSystemsCount] = useState<number>(3);
  const [bpm, setBpm] = useState<number>(initialBpm);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(
    initialMetronomeEnabled,
  );
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackScope, setPlaybackScope] = useState<PlaybackScope>('all');
  const [activeEventIndex, setActiveEventIndex] = useState<number | null>(null);
  const [activePulseStep, setActivePulseStep] = useState<number | null>(null);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const beatTimeoutsRef = useRef<Set<number>>(new Set());
  const systemCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lastSystemRef = useRef<number | null>(null);
  const prevLocalIdxRef = useRef<number | null>(null);

  const clearBeatTimeouts = useCallback(() => {
    for (const id of beatTimeoutsRef.current) {
      window.clearTimeout(id);
    }
    beatTimeoutsRef.current.clear();
  }, []);

  useEffect(() => {
    setBookId(initialBookId);
    setTimeSignature(initialTimeSignature);
    setBpm(initialBpm);
    setMetronomeEnabled(initialMetronomeEnabled);
  }, [
    initialBookId,
    initialTimeSignature,
    initialBpm,
    initialMetronomeEnabled,
    isOpen,
  ]);

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    clearBeatTimeouts();
    lastSystemRef.current = null;
    prevLocalIdxRef.current = null;
    setIsPlaying(false);
    setActiveEventIndex(null);
    setActivePulseStep(null);
  }, [clearBeatTimeouts]);

  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
    }
    return () => {
      stopPlayback();
    };
  }, [isOpen, stopPlayback]);

  const totalBars = measuresPerSystem * systemsCount;
  const { quartersPerBar, beatsPerBar } = TIME_SIGNATURE_SPECS[timeSignature];

  const { allEvents, systems } = useMemo(() => {
    const matchingItems = RHYTHM_TREATISE_CATALOG.filter(
      (entry) =>
        entry.book === bookId &&
        entry.compatibleTimeSignatures.includes(timeSignature),
    );
    const pool =
      matchingItems.length > 0
        ? matchingItems
        : RHYTHM_TREATISE_CATALOG.filter((entry) =>
            entry.compatibleTimeSignatures.includes(timeSignature),
          );

    const sequence = buildMultiMeasureSequence(pool, totalBars, quartersPerBar);

    const slices: SystemSlice[] = [];
    const beatsPerSystem = measuresPerSystem * quartersPerBar;
    let currentBeats = 0;
    let sysIdx = 0;
    let sliceEvents: RhythmEvent[] = [];
    let sliceStartOffset = 0;

    sequence.forEach((ev, idx) => {
      if (
        sliceEvents.length > 0 &&
        currentBeats + ev.durationBeats > beatsPerSystem + 1e-4 &&
        sysIdx < systemsCount - 1
      ) {
        slices.push({
          systemIndex: sysIdx,
          startBar: sysIdx * measuresPerSystem + 1,
          endBar: (sysIdx + 1) * measuresPerSystem,
          globalEventOffset: sliceStartOffset,
          events: sliceEvents,
        });
        sysIdx += 1;
        sliceEvents = [];
        sliceStartOffset = idx;
        currentBeats = 0;
      }

      sliceEvents.push(ev);
      currentBeats += ev.durationBeats;
    });

    if (sliceEvents.length > 0) {
      slices.push({
        systemIndex: sysIdx,
        startBar: sysIdx * measuresPerSystem + 1,
        endBar: Math.min(totalBars, (sysIdx + 1) * measuresPerSystem),
        globalEventOffset: sliceStartOffset,
        events: sliceEvents,
      });
    }

    return { allEvents: sequence, systems: slices };
  }, [
    bookId,
    timeSignature,
    totalBars,
    quartersPerBar,
    measuresPerSystem,
    systemsCount,
  ]);

  useEffect(() => {
    if (isPlaying) {
      stopPlayback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, timeSignature, measuresPerSystem, systemsCount]);

  // Mueve el sistema vertical al cambiar de sistema y desplaza el scroll horizontal solo cuando la nota sale del cuadro
  useEffect(() => {
    if (!isPlaying || activeEventIndex === null) {
      lastSystemRef.current = null;
      prevLocalIdxRef.current = null;
      return;
    }

    const targetSystemIndex =
      typeof playbackScope === 'number'
        ? playbackScope
        : (systems.find(
            (sys) =>
              activeEventIndex >= sys.globalEventOffset &&
              activeEventIndex < sys.globalEventOffset + sys.events.length,
          )?.systemIndex ?? null);

    if (targetSystemIndex === null) return;

    const targetSystem = systems[targetSystemIndex];
    const cardEl = systemCardRefs.current[targetSystemIndex];
    if (!targetSystem || !cardEl) return;

    const localIdx =
      typeof playbackScope === 'number'
        ? activeEventIndex
        : activeEventIndex - targetSystem.globalEventOffset;

    const isLoopWrap =
      prevLocalIdxRef.current !== null && localIdx < prevLocalIdxRef.current;
    prevLocalIdxRef.current = localIdx;

    if (lastSystemRef.current !== targetSystemIndex) {
      lastSystemRef.current = targetSystemIndex;
      cardEl.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
      });
    }

    const scrollContainer = cardEl.querySelector<HTMLElement>(
      '.overflow-x-auto',
    );
    const totalSystemEvents = targetSystem.events.length;

    if (scrollContainer && totalSystemEvents > 1) {
      const maxScroll = Math.max(
        0,
        scrollContainer.scrollWidth - scrollContainer.clientWidth,
      );
      if (maxScroll <= 0) return;

      if (isLoopWrap || localIdx === 0) {
        scrollContainer.scrollLeft = 0;
        return;
      }

      const ratio = Math.max(0, Math.min(1, localIdx / (totalSystemEvents - 1)));
      const eventX = ratio * scrollContainer.scrollWidth;
      const viewStart = scrollContainer.scrollLeft;
      const viewEnd = viewStart + scrollContainer.clientWidth;

      // Solo desplaza cuando la figura está cerca del borde derecho o ya quedó fuera
      if (eventX > viewEnd - 90) {
        scrollContainer.scrollLeft = Math.min(
          maxScroll,
          eventX - scrollContainer.clientWidth * 0.35,
        );
      } else if (eventX < viewStart + 40) {
        scrollContainer.scrollLeft = Math.max(0, eventX - 80);
      }
    }
  }, [isPlaying, activeEventIndex, playbackScope, systems]);

  const startPatternPlayback = useCallback(
    async (
      scope: PlaybackScope,
      eventsToPlay: RhythmEvent[],
      barsCount: number,
    ) => {
      if (eventsToPlay.length === 0) return;

      stopPlayback();
      const ctx = await ensureAudioContext();

      const pattern: RhythmPattern = {
        id: `treatise-multisystem-${bookId}-${timeSignature}-${String(scope)}`,
        name:
          scope === 'all'
            ? `Libro ${bookId} · Todos los sistemas`
            : `Libro ${bookId} · Sistema ${scope + 1}`,
        timeSignature,
        bars: barsCount,
        events: eventsToPlay,
      };

      const scheduler = new LookaheadScheduler({
        bpm,
        timeSignature,
        metronomeEnabled,
        loop: loopEnabled,
        pattern,
        onScheduleBeat: (beatEvent) => {
          const delayMs = Math.max(0, (beatEvent.time - ctx.currentTime) * 1000);
          const timeoutId = window.setTimeout(() => {
            beatTimeoutsRef.current.delete(timeoutId);
            if (!scheduler.isRunning()) return;
            setActivePulseStep(
              timeSignature === '6/8'
                ? beatEvent.beatInBar < 3
                  ? 0
                  : 1
                : beatEvent.beatInBar,
            );
          }, delayMs);
          beatTimeoutsRef.current.add(timeoutId);
        },
        onActiveEventChange: (idx) => {
          setActiveEventIndex(idx);
        },
        onPlaybackEnd: () => {
          stopPlayback();
        },
      });

      schedulerRef.current = scheduler;
      setPlaybackScope(scope);
      setIsPlaying(true);
      await scheduler.start();
    },
    [
      bookId,
      timeSignature,
      bpm,
      metronomeEnabled,
      loopEnabled,
      stopPlayback,
      clearBeatTimeouts,
    ],
  );

  const handleToggleAll = async () => {
    if (isPlaying && playbackScope === 'all') {
      stopPlayback();
      return;
    }
    await startPatternPlayback('all', allEvents, totalBars);
  };

  const handleToggleSystem = async (sys: SystemSlice) => {
    if (isPlaying && playbackScope === sys.systemIndex) {
      stopPlayback();
      return;
    }
    const sysBars = Math.max(1, sys.endBar - sys.startBar + 1);
    await startPatternPlayback(sys.systemIndex, sys.events, sysBars);
  };

  const handleBpmChange = (nextBpm: number) => {
    const clamped = Math.min(200, Math.max(40, nextBpm));
    setBpm(clamped);
    schedulerRef.current?.setBpm(clamped);
  };

  const handleMetronomeToggle = () => {
    setMetronomeEnabled((prev) => {
      const next = !prev;
      schedulerRef.current?.setMetronomeEnabled(next);
      return next;
    });
  };

  const handleLoopToggle = () => {
    setLoopEnabled((prev) => {
      const next = !prev;
      schedulerRef.current?.setLoop(next);
      return next;
    });
  };

  if (!isOpen) return null;

  const bookMeta = TREATISE_BOOKS.find((b) => b.id === bookId);
  const pulseSlots =
    timeSignature === '6/8'
      ? ['Pulso 1 (1·la·le)', 'Pulso 2 (2·la·le)']
      : Array.from({ length: beatsPerBar }, (_, i) => `Tiempo ${i + 1}`);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Práctica de lectura en varios sistemas"
    >
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6 shadow-2xl space-y-4 text-slate-100">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Lectura Continua · {systems.length}{' '}
              {systems.length === 1 ? 'Sistema' : 'Sistemas'} ({totalBars}{' '}
              compases)
            </span>
            <h3 className="text-xl font-bold text-white mt-0.5">
              {bookMeta
                ? `${bookMeta.roman}: ${bookMeta.title}`
                : 'Práctica en sistemas'}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {timeSignature === '6/8'
                ? 'Compás compuesto 6/8: cuenta 1 · la · le · 2 · la · le (2 pulsos de negra con puntillo por compás).'
                : `Compás simple ${timeSignature}: cada pulso vale 1 negra (${quartersPerBar} pulsos por compás).`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            Cerrar
          </button>
        </div>

        <div className="sticky top-0 z-20 rounded-xl border border-slate-700/90 bg-slate-950 p-3 shadow-lg space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleToggleAll()}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                  isPlaying && playbackScope === 'all'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-500 text-slate-950'
                }`}
              >
                {isPlaying && playbackScope === 'all'
                  ? 'Detener todo'
                  : 'Tocar todos los sistemas'}
              </button>

              {isPlaying && (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 cursor-pointer"
                >
                  Detener
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-200">
                <span>
                  Tempo: <strong>{bpm}</strong>
                </span>
                <input
                  type="range"
                  min={40}
                  max={200}
                  value={bpm}
                  onChange={(e) => handleBpmChange(Number(e.target.value))}
                  className="w-20 sm:w-24 accent-emerald-400"
                />
              </label>

              <button
                type="button"
                onClick={handleMetronomeToggle}
                className={`rounded-lg px-2.5 py-1.5 font-semibold border cursor-pointer ${
                  metronomeEnabled
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                Metrónomo {metronomeEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={handleLoopToggle}
                className={`rounded-lg px-2.5 py-1.5 font-semibold border cursor-pointer ${
                  loopEnabled
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                Bucle {loopEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-slate-900 px-3 py-2 text-xs">
            <span className="font-mono text-slate-300">
              {isPlaying ? 'Pulso activo:' : 'Pulsa reproducir para seguir el pulso'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {pulseSlots.map((label, idx) => {
                const active = isPlaying && activePulseStep === idx;
                return (
                  <span
                    key={label}
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] border ${
                      active
                        ? 'border-emerald-400 bg-emerald-400 text-slate-950 font-bold'
                        : 'border-slate-800 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-2 border-t border-slate-800/80">
            <label className="space-y-1">
              <span className="text-slate-400 block">Libro</span>
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value as TreatiseBookId)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100"
              >
                {TREATISE_BOOKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.roman} — {b.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400 block">Compás</span>
              <select
                value={timeSignature}
                onChange={(e) =>
                  setTimeSignature(e.target.value as TimeSignature)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100"
              >
                {TIME_SIGNATURES.map((ts) => (
                  <option key={ts} value={ts}>
                    {ts} {ts === '6/8' ? '(Compuesto)' : '(Simple)'}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-slate-400 block">Sistemas y compases</span>
              <div className="flex gap-2">
                <select
                  value={systemsCount}
                  onChange={(e) => setSystemsCount(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
                >
                  <option value={2}>2 sistemas</option>
                  <option value={3}>3 sistemas</option>
                  <option value={4}>4 sistemas</option>
                </select>
                <select
                  value={measuresPerSystem}
                  onChange={(e) => setMeasuresPerSystem(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
                >
                  <option value={2}>2 comp./sist.</option>
                  <option value={3}>3 comp./sist.</option>
                  <option value={4}>4 comp./sist.</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {systems.map((sys) => {
            const isThisSystemPlaying =
              isPlaying && playbackScope === sys.systemIndex;

            const localActiveIndex =
              !isPlaying || activeEventIndex === null
                ? null
                : playbackScope === 'all'
                  ? activeEventIndex >= sys.globalEventOffset &&
                    activeEventIndex <
                      sys.globalEventOffset + sys.events.length
                    ? activeEventIndex - sys.globalEventOffset
                    : null
                  : playbackScope === sys.systemIndex
                    ? activeEventIndex
                    : null;

            const isSystemCurrentlyHighlighted = localActiveIndex !== null;

            return (
              <div
                key={sys.systemIndex}
                ref={(el) => {
                  systemCardRefs.current[sys.systemIndex] = el;
                }}
                className={`rounded-xl border p-3 space-y-2 ${
                  isSystemCurrentlyHighlighted
                    ? 'border-emerald-500/70 bg-emerald-950/15'
                    : 'border-slate-800 bg-slate-950/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-100">
                      Sistema {sys.systemIndex + 1}
                    </span>
                    <span className="text-slate-400">
                      Compases {sys.startBar}–{sys.endBar}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleSystem(sys)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      isThisSystemPlaying
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-emerald-300 hover:border-emerald-500/60'
                    }`}
                  >
                    {isThisSystemPlaying
                      ? `Detener Sist. ${sys.systemIndex + 1}`
                      : `Tocar Sist. ${sys.systemIndex + 1}`}
                  </button>
                </div>

                <RhythmNotation
                  events={sys.events}
                  timeSignature={timeSignature}
                  activeEventIndex={localActiveIndex}
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <p className="text-xs text-slate-400">
            Consejo: lee un sistema completo antes de pasar al siguiente sin detener el pulso interno.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={stopPlayback}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              Detener
            </button>
            <button
              type="button"
              onClick={() => void handleToggleAll()}
              className={`rounded-xl px-5 py-2 text-xs font-bold cursor-pointer ${
                isPlaying && playbackScope === 'all'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {isPlaying && playbackScope === 'all'
                ? 'Detener todo'
                : 'Tocar todos los sistemas'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}