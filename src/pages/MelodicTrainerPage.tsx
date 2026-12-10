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
  type ScaleOrModeSelection,
} from '../components';
import {
  MELODIC_PATTERNS,
  resolvePatternToNotes,
} from '../data/melodicPatterns';
import { MODES, SCALES } from '../data/scalesAndModes';
import type { NoteName } from '../types';
import {
  GuitarFretboard,
  PianoKeyboard,
  type FretboardBoxOption,
} from '../visualization';

type InstrumentView = 'guitar' | 'piano';

const GUITAR_BOX_OPTIONS: { value: FretboardBoxOption; label: string }[] = [
  { value: 'all', label: 'All (0–15)' },
  { value: 1, label: 'Box 1' },
  { value: 2, label: 'Box 2' },
  { value: 3, label: 'Box 3' },
  { value: 4, label: 'Box 4' },
  { value: 5, label: 'Box 5' },
];

/**
 * Main Phase 2 Melodic & Scale Trainer view.
 * Combines root/scale/mode/pattern/subdivision controls with Guitar-first
 * and Piano visualizations synchronized to the LookaheadScheduler.
 */
export function MelodicTrainerPage() {
  const [root, setRoot] = useState<NoteName>('C');
  const [scaleOrMode, setScaleOrMode] = useState<ScaleOrModeSelection>({
    kind: 'scale',
    id: 'major',
  });
  const [patternId, setPatternId] = useState<string>(MELODIC_PATTERNS[0].id);
  const [subdivision, setSubdivision] = useState<MelodicSubdivision>('eighth');

  const [instrument, setInstrument] = useState<InstrumentView>('guitar');
  const [guitarBox, setGuitarBox] = useState<FretboardBoxOption>('all');

  const [bpm, setBpm] = useState(92);
  const [metronomeEnabled, setMetronomeEnabled] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [currentBeatInBar, setCurrentBeatInBar] = useState<number | null>(null);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const tapTempoRef = useRef(createTapTempo());

  const activeIntervals = useMemo(() => {
    if (scaleOrMode.kind === 'scale') {
      return (SCALES.find((s) => s.id === scaleOrMode.id) ?? SCALES[0]).intervals;
    }
    return (MODES.find((m) => m.id === scaleOrMode.id) ?? MODES[0]).intervals;
  }, [scaleOrMode]);

  const activePattern = useMemo(
    () => MELODIC_PATTERNS.find((p) => p.id === patternId) ?? MELODIC_PATTERNS[0],
    [patternId],
  );

  const resolvedNotes = useMemo(
    () => resolvePatternToNotes(activePattern, root, activeIntervals, 48),
    [activePattern, root, activeIntervals],
  );

  const melodicSequence: MelodicNoteEvent[] = useMemo(
    () =>
      resolvedNotes.map((n) => ({
        frequencyHz: n.frequencyHz,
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
      timeSignature: '4/4',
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
    scheduler.setMelodicSequence(melodicSequence, subdivision);
    scheduler.setBpm(bpm);
    scheduler.setMetronomeEnabled(metronomeEnabled);
    scheduler.setLoop(loopEnabled);
    await scheduler.start();
    setIsPlaying(true);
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
      {/* Instrument Switch & Guitar Box Selector */}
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
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Guitar position box">
            {GUITAR_BOX_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => setGuitarBox(opt.value)}
                className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  guitarBox === opt.value
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Synchronized Guitar or Piano Visualization */}
      {instrument === 'guitar' ? (
        <GuitarFretboard
          root={root}
          intervals={activeIntervals}
          box={guitarBox}
          activeMidi={activeMidi}
        />
      ) : (
        <PianoKeyboard
          root={root}
          intervals={activeIntervals}
          activeMidi={activeMidi}
        />
      )}

      {/* Live Pattern Note Sequence Strip */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
          <span>Active Pattern Sequence</span>
          <span>{resolvedNotes.length} notes</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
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
        timeSignature="4/4"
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
        patternId={patternId}
        subdivision={subdivision}
        onRootChange={setRoot}
        onScaleOrModeChange={setScaleOrMode}
        onPatternChange={setPatternId}
        onSubdivisionChange={setSubdivision}
      />
    </div>
  );
}
