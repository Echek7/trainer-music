import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LookaheadScheduler,
  createTapTempo,
  type MelodicNoteEvent,
  type MelodicSubdivision,
} from '../audio';
import {
  MelodicControls,
  TransportControls,
  type PatternSourceMode,
  type ScaleOrModeSelection,
} from '../components';
import {
  MELODIC_PATTERNS,
  resolvePatternToNotes,
  resolvePerStringPositionPattern,
  resolvePositionBoundPattern,
  type CustomPatternMode,
} from '../data/melodicPatterns';
import {
  GUITAR_STANDARD_TUNING_MIDI,
  MODES,
  SCALES,
  getFretboardPositions,
  getGuitarPositionNotes,
  getGuitarPositions,
} from '../data/scalesAndModes';
import type { NoteName, Pattern, TimeSignature } from '../types';
import {
  GuitarFretboard,
  PianoKeyboard,
  type GuitarPositionOption,
} from '../visualization';

type InstrumentView = 'guitar' | 'piano';

interface TabColumn {
  stepIndex: number;
  note: NoteName;
  midi: number;
  isRoot: boolean;
  stepUnits: number;
  /** 0 = 1st string (high E) .. 5 = 6th string (low E) for classic TAB top-to-bottom layout */
  tabRow: number | null;
  fret: number | null;
}

const TAB_STRING_LABELS = ['e', 'B', 'G', 'D', 'A', 'E'] as const;

/**
 * Main Phase 2 Melodic & Scale Trainer view.
 * Combines 2-octave round-trip pattern traversal, 7/5-position guitar neck views,
 * custom degree pattern builder, and beat-locked subdivisions.
 */
export function MelodicTrainerPage() {
  const [root, setRoot] = useState<NoteName>('C');
  const [scaleOrMode, setScaleOrMode] = useState<ScaleOrModeSelection>({
    kind: 'scale',
    id: 'major',
  });
  const [patternMode, setPatternMode] = useState<PatternSourceMode>('preset');
  const [patternId, setPatternId] = useState<string>(MELODIC_PATTERNS[0].id);
  const [customDegrees, setCustomDegrees] = useState<number[]>([1, 3, 5]);
  const [customMode, setCustomMode] = useState<CustomPatternMode>('continuous');
  const [roundTrip, setRoundTrip] = useState(true);
  const [subdivision, setSubdivision] = useState<MelodicSubdivision>('triplet');
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');

  const [instrument, setInstrument] = useState<InstrumentView>('guitar');
  const [guitarPosition, setGuitarPosition] =
    useState<GuitarPositionOption>('all');

  const [bpm, setBpm] = useState(88);
  const [metronomeEnabled, setMetronomeEnabled] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [currentBeatInBar, setCurrentBeatInBar] = useState<number | null>(null);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const tapTempoRef = useRef(createTapTempo());
  const tabScrollRef = useRef<HTMLDivElement | null>(null);

  const activeScaleId =
    scaleOrMode.kind === 'scale' ? scaleOrMode.id : undefined;

  const activeIntervals = useMemo(() => {
    if (scaleOrMode.kind === 'scale') {
      return (SCALES.find((s) => s.id === scaleOrMode.id) ?? SCALES[0]).intervals;
    }
    return (MODES.find((m) => m.id === scaleOrMode.id) ?? MODES[0]).intervals;
  }, [scaleOrMode]);

  const positionOptions = useMemo(
    () => getGuitarPositions(root, activeIntervals, activeScaleId),
    [root, activeIntervals, activeScaleId],
  );

  // Clamp guitarPosition if switching from a 7-position scale to a 5-position scale
  const effectiveGuitarPosition: GuitarPositionOption = useMemo(() => {
    if (guitarPosition === 'all') return 'all';
    return guitarPosition <= positionOptions.length ? guitarPosition : 'all';
  }, [guitarPosition, positionOptions.length]);

  const activePattern: Pattern = useMemo(() => {
    if (patternMode === 'custom') {
      return {
        id: 'custom-pattern',
        name: 'Custom Pattern',
        degreeSequence: customDegrees,
        direction: 'ascending',
      };
    }
    return MELODIC_PATTERNS.find((p) => p.id === patternId) ?? MELODIC_PATTERNS[0];
  }, [patternMode, patternId, customDegrees]);

  const resolvedNotes = useMemo(() => {
    const stepsPerBeat: Record<MelodicSubdivision, number> = {
      quarter: 1,
      eighth: 2,
      triplet: 3,
      sixteenth: 4,
    };

    if (patternMode === 'custom' && customMode === 'per_string') {
      const posToUse =
        effectiveGuitarPosition === 'all' ? 1 : effectiveGuitarPosition;
      const boxNotes = getGuitarPositionNotes(
        root,
        activeIntervals,
        posToUse,
        activeScaleId,
      );
      return resolvePerStringPositionPattern(
        activePattern,
        boxNotes,
        roundTrip,
        stepsPerBeat[subdivision],
      );
    }

    if (instrument === 'guitar' && effectiveGuitarPosition !== 'all') {
      const boxNotes = getGuitarPositionNotes(
        root,
        activeIntervals,
        effectiveGuitarPosition,
        activeScaleId,
      );
      return resolvePositionBoundPattern(
        activePattern,
        boxNotes,
        roundTrip,
        stepsPerBeat[subdivision],
      );
    }

    return resolvePatternToNotes(activePattern, root, activeIntervals, {
      octaves: 2,
      roundTrip,
    });
  }, [
    instrument,
    effectiveGuitarPosition,
    patternMode,
    customMode,
    root,
    activeIntervals,
    activeScaleId,
    activePattern,
    roundTrip,
    subdivision,
  ]);

  // Build SVG tablature / piano roll columns
  const tabColumns: TabColumn[] = useMemo(() => {
    const candidatePositions =
      effectiveGuitarPosition !== 'all'
        ? getGuitarPositionNotes(
            root,
            activeIntervals,
            effectiveGuitarPosition,
            activeScaleId,
          )
        : getFretboardPositions(root, activeIntervals, 0, 15, activeScaleId);

    const midiToFretMap = new Map<number, { stringIndex: number; fret: number }>();
    for (const pos of candidatePositions) {
      if (!midiToFretMap.has(pos.midi)) {
        midiToFretMap.set(pos.midi, {
          stringIndex: pos.stringIndex,
          fret: pos.fret,
        });
      }
    }

    return resolvedNotes.map((n) => {
      let match = midiToFretMap.get(n.midi);
      if (!match) {
        for (let s = 0; s < GUITAR_STANDARD_TUNING_MIDI.length; s++) {
          const fret = n.midi - GUITAR_STANDARD_TUNING_MIDI[s];
          if (fret >= 0 && fret <= 20) {
            match = { stringIndex: s, fret };
            break;
          }
        }
      }
      return {
        stepIndex: n.stepIndex,
        note: n.note,
        midi: n.midi,
        isRoot: n.isRoot,
        stepUnits: n.stepUnits,
        tabRow: match ? 5 - match.stringIndex : null,
        fret: match ? match.fret : null,
      };
    });
  }, [resolvedNotes, root, activeIntervals, activeScaleId, effectiveGuitarPosition]);

  // Autoscroll horizontally to keep the active step centered
  useEffect(() => {
    if (activeStepIndex === null || !tabScrollRef.current) return;
    const colWidth = 54;
    const targetScrollLeft = Math.max(
      0,
      activeStepIndex * colWidth - tabScrollRef.current.clientWidth / 2 + colWidth / 2,
    );
    tabScrollRef.current.scrollTo({
      left: targetScrollLeft,
      behavior: 'smooth',
    });
  }, [activeStepIndex]);

  const melodicSequence: MelodicNoteEvent[] = useMemo(
    () =>
      resolvedNotes.map((n) => ({
        frequencyHz: n.frequencyHz,
        stepUnits: n.stepUnits,
        accent: n.isRoot,
      })),
    [resolvedNotes],
  );

  const activeMidi =
    activeStepIndex !== null && resolvedNotes[activeStepIndex]
      ? resolvedNotes[activeStepIndex].midi
      : null;

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    setIsPlaying(false);
    setActiveStepIndex(null);
    setCurrentBeatInBar(null);
  }, []);

  useEffect(() => {
    const scheduler = new LookaheadScheduler({
      bpm,
      timeSignature,
      metronomeEnabled,
      loop: loopEnabled,
      melodicSequence,
      subdivision,
      onScheduleBeat: (event, ctx) => {
        const delayMs = Math.max(0, (event.time - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (scheduler.isRunning()) {
            setCurrentBeatInBar(event.beatInBar);
          }
        }, delayMs);
      },
      onActiveMelodicStepChange: (stepIndex) => {
        setActiveStepIndex(stepIndex);
      },
      onPlaybackEnd: () => {
        setIsPlaying(false);
        setActiveStepIndex(null);
        setCurrentBeatInBar(null);
      },
    });
    schedulerRef.current = scheduler;

    return () => {
      scheduler.stop();
      schedulerRef.current = null;
    };
    // Intentionally mounted once; live updates flow through scheduler setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scheduler = schedulerRef.current;
    if (!scheduler) return;
    if (scheduler.isRunning()) {
      stopPlayback();
    }
    scheduler.setMelodicSequence(melodicSequence, subdivision);
  }, [melodicSequence, subdivision, stopPlayback]);

  const handlePlay = async () => {
    const scheduler = schedulerRef.current;
    if (!scheduler || melodicSequence.length === 0) return;
    scheduler.setTimeSignature(timeSignature);
    scheduler.setMelodicSequence(melodicSequence, subdivision);
    scheduler.setBpm(bpm);
    scheduler.setMetronomeEnabled(metronomeEnabled);
    scheduler.setLoop(loopEnabled);
    await scheduler.start();
    setIsPlaying(true);
  };

  const handleTimeSignatureChange = (nextTs: TimeSignature) => {
    setTimeSignature(nextTs);
    if (schedulerRef.current?.isRunning()) {
      stopPlayback();
    }
    schedulerRef.current?.setTimeSignature(nextTs);
  };

  const handleBpmChange = (nextBpm: number) => {
    setBpm(nextBpm);
    schedulerRef.current?.setBpm(nextBpm);
  };

  const handleTapTempo = () => {
    const tapped = tapTempoRef.current.tap();
    if (tapped !== null) {
      handleBpmChange(tapped);
    }
  };

  const handleToggleMetronome = () => {
    const next = !metronomeEnabled;
    setMetronomeEnabled(next);
    schedulerRef.current?.setMetronomeEnabled(next);
  };

  const handleToggleLoop = () => {
    const next = !loopEnabled;
    setLoopEnabled(next);
    schedulerRef.current?.setLoop(next);
  };

  const tabColWidth = 54;
  const tabLeftPad = 36;
  const tabSvgWidth = Math.max(480, tabLeftPad + tabColumns.length * tabColWidth + 24);
  const tabSvgHeight = 168;
  const stringTopY = 24;
  const stringGap = 20;

  // Piano roll vertical range bounds
  const pianoRollHeight = 156;
  const minMidi = useMemo(() => {
    if (tabColumns.length === 0) return 48;
    return Math.min(...tabColumns.map((c) => c.midi)) - 2;
  }, [tabColumns]);
  const maxMidi = useMemo(() => {
    if (tabColumns.length === 0) return 72;
    return Math.max(...tabColumns.map((c) => c.midi)) + 2;
  }, [tabColumns]);
  const midiSpan = Math.max(12, maxMidi - minMidi);
// Rhythm grid calculation: measures, beats, and subdivision/figure labels
  const rhythmGrid = useMemo(() => {
    const beatsPerBarMap: Record<TimeSignature, number> = {
      '2/4': 2,
      '3/4': 3,
      '4/4': 4,
      '6/8': 2, // compound duple (2 dotted-quarter beats of 3 eighths each)
    };
    const stepsPerBeatMap: Record<MelodicSubdivision, number> = {
      quarter: 1,
      eighth: 2,
      triplet: 3,
      sixteenth: 4,
    };
    const figureLabelMap: Record<MelodicSubdivision, string> = {
      quarter: 'Negra (1/4)',
      eighth: 'Corchea (1/8)',
      triplet: 'Tresillo (3)',
      sixteenth: 'Semicorchea (1/16)',
    };

    const beatsPerBar = beatsPerBarMap[timeSignature] ?? 4;
    const stepsPerBeat =
      timeSignature === '6/8' && subdivision === 'eighth'
        ? 3
        : timeSignature === '6/8' && subdivision === 'sixteenth'
          ? 6
          : stepsPerBeatMap[subdivision] ?? 1;
    const stepsPerBar = Math.max(1, beatsPerBar * stepsPerBeat);
    const totalBars = Math.max(1, Math.ceil(tabColumns.length / stepsPerBar));

    return {
      beatsPerBar,
      stepsPerBeat,
      stepsPerBar,
      totalBars,
      figureLabel: figureLabelMap[subdivision] ?? subdivision,
    };
  }, [tabColumns.length, timeSignature, subdivision]);
  return (
    <div className="space-y-5">
      {/* Instrument Switch & Scale-Aware Position Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3 sm:p-4">
        <div
          className="grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800"
          role="tablist"
          aria-label="Instrument visualization"
        >
          <button
            type="button"
            role="tab"
            aria-selected={instrument === 'guitar'}
            onClick={() => setInstrument('guitar')}
            className={`min-h-[44px] rounded-lg px-5 py-2 text-sm font-semibold transition ${
              instrument === 'guitar'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Guitar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={instrument === 'piano'}
            onClick={() => setInstrument('piano')}
            className={`min-h-[44px] rounded-lg px-5 py-2 text-sm font-semibold transition ${
              instrument === 'piano'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Piano
          </button>
        </div>

        {instrument === 'guitar' && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Guitar neck position"
            >
              <button
                type="button"
                onClick={() => setGuitarPosition('all')}
                className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  effectiveGuitarPosition === 'all'
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                All (0–15)
              </button>
              {positionOptions.map((pos) => (
                <button
                  key={pos.position}
                  type="button"
                  onClick={() => setGuitarPosition(pos.position)}
                  className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    effectiveGuitarPosition === pos.position
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Synchronized Guitar or Piano Visualization */}
      {instrument === 'guitar' ? (
        <GuitarFretboard
          root={root}
          intervals={activeIntervals}
          scaleId={activeScaleId}
          position={effectiveGuitarPosition}
          activeMidi={activeMidi}
        />
      ) : (
        <PianoKeyboard
          root={root}
          intervals={activeIntervals}
          activeMidi={activeMidi}
        />
      )}

      {/* Dynamic SVG Tablature (Guitar) or Piano Roll (Piano) with Autoscroll */}
      {/* Dynamic SVG Tablature (Guitar) or Piano Roll (Piano) with Autoscroll */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-wider text-slate-400">
          <span>
            {instrument === 'guitar'
              ? `Tablatura (${roundTrip ? 'Ida y vuelta' : 'Solo ida'} · ${rhythmGrid.figureLabel} · ${timeSignature})`
              : `Piano Roll (${roundTrip ? 'Ida y vuelta' : 'Solo ida'} · ${rhythmGrid.figureLabel} · ${timeSignature})`}
          </span>
          <span className="text-slate-300">
            {rhythmGrid.totalBars} {rhythmGrid.totalBars === 1 ? 'compás' : 'compases'} · {tabColumns.length} pasos
          </span>
        </div>

        <div
          ref={tabScrollRef}
          className="overflow-x-auto rounded-xl border border-slate-800/90 bg-slate-950/80"
        >
          {instrument === 'guitar' ? (
            <svg
              width={tabSvgWidth}
              height={tabSvgHeight + 14}
              viewBox={`0 0 ${tabSvgWidth} ${tabSvgHeight + 14}`}
              className="block select-none font-mono"
              role="img"
              aria-label="Synchronized SVG guitar tablature"
            >
              {/* Alternating measure shading & measure/beat guides */}
              {Array.from({ length: rhythmGrid.totalBars }).map((_, barIdx) => {
                const barStartStep = barIdx * rhythmGrid.stepsPerBar;
                const barX = tabLeftPad + barStartStep * tabColWidth;
                const barWidth = rhythmGrid.stepsPerBar * tabColWidth;

                return (
                  <g key={`tab-bar-${barIdx}`}>
                    {barIdx % 2 === 1 && (
                      <rect
                        x={barX}
                        y={14}
                        width={barWidth}
                        height={stringGap * 5 + 20}
                        fill="rgba(148, 163, 184, 0.035)"
                      />
                    )}

                    {/* Measure number & strong barline */}
                    <text
                      x={barX + 4}
                      y={11}
                      fill="#cbd5e1"
                      fontSize="10"
                      fontWeight="700"
                    >
                      c.{barIdx + 1}
                    </text>
                    <line
                      x1={barX}
                      y1={14}
                      x2={barX}
                      y2={stringTopY + stringGap * 5 + 14}
                      stroke="#64748b"
                      strokeWidth="1.5"
                    />

                    {/* Beat markers inside the measure */}
                    {Array.from({ length: rhythmGrid.beatsPerBar }).map(
                      (__, beatIdx) => {
                        const beatStep = barStartStep + beatIdx * rhythmGrid.stepsPerBeat;
                        if (beatStep >= tabColumns.length) return null;
                        const beatX = tabLeftPad + beatStep * tabColWidth;

                        return (
                          <g key={`tab-beat-${barIdx}-${beatIdx}`}>
                            {beatIdx > 0 && (
                              <line
                                x1={beatX}
                                y1={16}
                                x2={beatX}
                                y2={stringTopY + stringGap * 5 + 8}
                                stroke="#334155"
                                strokeDasharray="2 3"
                                strokeWidth="1"
                              />
                            )}
                            <text
                              x={beatX + 4}
                              y={stringTopY + stringGap * 5 + 18}
                              fill="#94a3b8"
                              fontSize="9"
                              fontWeight="600"
                            >
                              t.{beatIdx + 1}
                            </text>
                          </g>
                        );
                      },
                    )}
                  </g>
                );
              })}

              {/* 6 String Lines & Labels */}
              {TAB_STRING_LABELS.map((label, rowIdx) => {
                const y = stringTopY + rowIdx * stringGap + 6;
                return (
                  <g key={label}>
                    <text
                      x={12}
                      y={y + 4}
                      fill="#94a3b8"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {label}
                    </text>
                    <line
                      x1={28}
                      y1={y}
                      x2={tabSvgWidth - 12}
                      y2={y}
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                  </g>
                );
              })}

              {/* Note Columns & Fret Numbers */}
              {tabColumns.map((col, idx) => {
                const cx = tabLeftPad + idx * tabColWidth + tabColWidth / 2;
                const isActive = activeStepIndex === col.stepIndex;
                const noteY =
                  col.tabRow !== null
                    ? stringTopY + col.tabRow * stringGap + 6
                    : stringTopY + 2.5 * stringGap + 6;

                return (
                  <g key={col.stepIndex}>
                    {isActive && (
                      <rect
                        x={cx - 18}
                        y={14}
                        width={36}
                        height={126}
                        rx={8}
                        fill="rgba(16, 185, 129, 0.12)"
                        stroke="#10b981"
                        strokeWidth="1"
                      />
                    )}

                    {col.fret !== null && (
                      <>
                        <rect
                          x={cx - 12}
                          y={noteY - 9}
                          width={24}
                          height={18}
                          rx={5}
                          fill={
                            isActive
                              ? '#34d399'
                              : col.isRoot
                                ? '#0f172a'
                                : '#1e293b'
                          }
                          stroke={
                            isActive
                              ? '#10b981'
                              : col.isRoot
                                ? '#38bdf8'
                                : '#475569'
                          }
                          strokeWidth="1.2"
                        />
                        <text
                          x={cx}
                          y={noteY + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill={
                            isActive
                              ? '#020617'
                              : col.isRoot
                                ? '#7dd3fc'
                                : '#f1f5f9'
                          }
                        >
                          {col.fret}
                        </text>
                      </>
                    )}

                    {/* Note name & duration badge below staff */}
                    <text
                      x={cx}
                      y={162}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isActive ? '700' : '500'}
                      fill={
                        isActive
                          ? '#34d399'
                          : col.isRoot
                            ? '#38bdf8'
                            : '#94a3b8'
                      }
                    >
                      {col.note}
                      {col.stepUnits > 1 ? `×${col.stepUnits}` : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <svg
              width={tabSvgWidth}
              height={pianoRollHeight + 14}
              viewBox={`0 0 ${tabSvgWidth} ${pianoRollHeight + 14}`}
              className="block select-none font-mono"
              role="img"
              aria-label="Synchronized SVG piano roll"
            >
              {/* Alternating measure shading & measure/beat guides */}
              {Array.from({ length: rhythmGrid.totalBars }).map((_, barIdx) => {
                const barStartStep = barIdx * rhythmGrid.stepsPerBar;
                const barX = tabLeftPad + barStartStep * tabColWidth;
                const barWidth = rhythmGrid.stepsPerBar * tabColWidth;

                return (
                  <g key={`pr-bar-${barIdx}`}>
                    {barIdx % 2 === 1 && (
                      <rect
                        x={barX}
                        y={14}
                        width={barWidth}
                        height={pianoRollHeight - 16}
                        fill="rgba(148, 163, 184, 0.035)"
                      />
                    )}

                    <text
                      x={barX + 4}
                      y={11}
                      fill="#cbd5e1"
                      fontSize="10"
                      fontWeight="700"
                    >
                      c.{barIdx + 1}
                    </text>
                    <line
                      x1={barX}
                      y1={14}
                      x2={barX}
                      y2={pianoRollHeight - 2}
                      stroke="#64748b"
                      strokeWidth="1.5"
                    />

                    {Array.from({ length: rhythmGrid.beatsPerBar }).map(
                      (__, beatIdx) => {
                        const beatStep = barStartStep + beatIdx * rhythmGrid.stepsPerBeat;
                        if (beatStep >= tabColumns.length) return null;
                        const beatX = tabLeftPad + beatStep * tabColWidth;

                        return (
                          <g key={`pr-beat-${barIdx}-${beatIdx}`}>
                            {beatIdx > 0 && (
                              <line
                                x1={beatX}
                                y1={16}
                                x2={beatX}
                                y2={pianoRollHeight - 14}
                                stroke="#334155"
                                strokeDasharray="2 3"
                                strokeWidth="1"
                              />
                            )}
                            <text
                              x={beatX + 4}
                              y={pianoRollHeight - 4}
                              fill="#94a3b8"
                              fontSize="9"
                              fontWeight="600"
                            >
                              t.{beatIdx + 1}
                            </text>
                          </g>
                        );
                      },
                    )}
                  </g>
                );
              })}

              {/* Horizontal reference guides */}
              {[0.2, 0.5, 0.8].map((ratio) => {
                const gy = 26 + ratio * (pianoRollHeight - 48);
                return (
                  <line
                    key={ratio}
                    x1={16}
                    y1={gy}
                    x2={tabSvgWidth - 12}
                    y2={gy}
                    stroke="#1e293b"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Connecting melodic contour line */}
              {tabColumns.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1.5"
                  points={tabColumns
                    .map((col, idx) => {
                      const cx = tabLeftPad + idx * tabColWidth + tabColWidth / 2;
                      const norm = (col.midi - minMidi) / midiSpan;
                      const cy =
                        pianoRollHeight - 20 - norm * (pianoRollHeight - 52);
                      return `${cx},${cy}`;
                    })
                    .join(' ')}
                />
              )}

              {/* Piano Roll Note Blocks */}
              {tabColumns.map((col, idx) => {
                const cx = tabLeftPad + idx * tabColWidth + tabColWidth / 2;
                const isActive = activeStepIndex === col.stepIndex;
                const norm = (col.midi - minMidi) / midiSpan;
                const cy =
                  pianoRollHeight - 20 - norm * (pianoRollHeight - 52);
                const octave = Math.floor(col.midi / 12) - 1;
                const barWidth = Math.max(26, Math.min(44, col.stepUnits * 24));

                return (
                  <g key={col.stepIndex}>
                    {isActive && (
                      <rect
                        x={cx - barWidth / 2 - 4}
                        y={16}
                        width={barWidth + 8}
                        height={pianoRollHeight - 28}
                        rx={8}
                        fill="rgba(16, 185, 129, 0.12)"
                        stroke="#10b981"
                        strokeWidth="1"
                      />
                    )}

                    <rect
                      x={cx - barWidth / 2}
                      y={cy - 10}
                      width={barWidth}
                      height={20}
                      rx={6}
                      fill={
                        isActive
                          ? '#34d399'
                          : col.isRoot
                            ? '#0f172a'
                            : '#1e293b'
                      }
                      stroke={
                        isActive
                          ? '#10b981'
                          : col.isRoot
                            ? '#38bdf8'
                            : '#475569'
                      }
                      strokeWidth="1.3"
                    />

                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={
                        isActive
                          ? '#020617'
                          : col.isRoot
                            ? '#7dd3fc'
                            : '#f1f5f9'
                      }
                    >
                      {col.note}
                      {octave}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>
      <TransportControls
        isPlaying={isPlaying}
        bpm={bpm}
        metronomeEnabled={metronomeEnabled}
        loopEnabled={loopEnabled}
        timeSignature={timeSignature}
        currentBeatInBar={currentBeatInBar}
        canPlay={melodicSequence.length > 0}
        onPlay={handlePlay}
        onStop={stopPlayback}
        onBpmChange={handleBpmChange}
        onTapTempo={handleTapTempo}
        onToggleMetronome={handleToggleMetronome}
        onToggleLoop={handleToggleLoop}
      />

      <MelodicControls
        root={root}
        scaleOrMode={scaleOrMode}
        patternMode={patternMode}
        patternId={patternId}
        customDegrees={customDegrees}
        customMode={customMode}
        subdivision={subdivision}
        timeSignature={timeSignature}
        roundTrip={roundTrip}
        onRootChange={setRoot}
        onScaleOrModeChange={setScaleOrMode}
        onPatternModeChange={setPatternMode}
        onPatternChange={setPatternId}
        onCustomModeChange={setCustomMode}
        onAddCustomDegree={(deg) =>
          setCustomDegrees((prev) => [...prev, deg])
        }
        onUndoCustomDegree={() =>
          setCustomDegrees((prev) => prev.slice(0, -1))
        }
        onClearCustomDegrees={() => setCustomDegrees([])}
        onSubdivisionChange={setSubdivision}
        onTimeSignatureChange={handleTimeSignatureChange}
        onToggleRoundTrip={() => setRoundTrip((prev) => !prev)}
      />
    </div>
  );
}