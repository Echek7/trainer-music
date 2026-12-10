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
  type GuitarTraversalMode,
} from '../data/melodicPatterns';
import {
  MODES,
  SCALES,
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
  const [roundTrip, setRoundTrip] = useState(true);
  const [subdivision, setSubdivision] = useState<MelodicSubdivision>('triplet');
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [traversalMode, setTraversalMode] =
    useState<GuitarTraversalMode>('continuous');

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

    if (instrument === 'guitar' && effectiveGuitarPosition !== 'all') {
      const boxNotes = getGuitarPositionNotes(
        root,
        activeIntervals,
        effectiveGuitarPosition,
        activeScaleId,
      );
      return traversalMode === 'per_string'
        ? resolvePerStringPositionPattern(
            activePattern,
            boxNotes,
            roundTrip,
            stepsPerBeat[subdivision],
          )
        : resolvePositionBoundPattern(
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
    traversalMode,
    root,
    activeIntervals,
    activeScaleId,
    activePattern,
    roundTrip,
    subdivision,
  ]);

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

            {effectiveGuitarPosition !== 'all' && (
              <div
                className="grid grid-cols-2 rounded-xl bg-slate-950 p-0.5 border border-slate-800"
                role="group"
                aria-label="Position traversal mode"
              >
                <button
                  type="button"
                  onClick={() => setTraversalMode('continuous')}
                  className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition ${
                    traversalMode === 'continuous'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Continuous
                </button>
                <button
                  type="button"
                  onClick={() => setTraversalMode('per_string')}
                  className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition ${
                    traversalMode === 'per_string'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Per String
                </button>
              </div>
            )}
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

      {/* Live 2-Octave Pattern Note Sequence Strip */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
          <span>
            Active Sequence (2 Octaves{roundTrip ? ' · Round-Trip' : ''})
          </span>
          <span>{resolvedNotes.length} notes</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          {resolvedNotes.map((n) => {
            const isActive = activeStepIndex === n.stepIndex;
            return (
              <span
                key={n.stepIndex}
                className={`inline-flex items-center justify-center min-w-[34px] rounded-lg px-2 py-1 text-xs font-mono font-bold transition ${
                  isActive
                    ? 'bg-emerald-400 text-slate-950 scale-110 shadow-md shadow-emerald-500/30'
                    : n.isRoot
                      ? 'border border-sky-500/50 bg-sky-500/15 text-sky-300'
                      : 'border border-slate-800 bg-slate-950/70 text-slate-300'
                }`}
              >
                {n.note}
                {n.stepUnits > 1 && (
                  <span className="ml-1 text-[10px] opacity-75">
                    ×{n.stepUnits}
                  </span>
                )}
              </span>
            );
          })}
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
        subdivision={subdivision}
        timeSignature={timeSignature}
        roundTrip={roundTrip}
        onRootChange={setRoot}
        onScaleOrModeChange={setScaleOrMode}
        onPatternModeChange={setPatternMode}
        onPatternChange={setPatternId}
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
