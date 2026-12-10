import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LookaheadScheduler,
  TIME_SIGNATURE_SPECS,
  createTapTempo,
} from '../audio';
import {
  CustomRhythmBuilder,
  PresetControls,
  TransportControls,
  type TrainerMode,
} from '../components';
import {
  getPresetsFor,
  makeRhythmEvent,
  type DifficultyLevel,
} from '../data/rhythms';
import type {
  RhythmEvent,
  RhythmFigure,
  RhythmPattern,
  TimeSignature,
} from '../types';
import { RhythmNotation } from '../visualization';

/**
 * Main Phase 1 Rhythm Trainer view.
 * Combines preset exercises (Levels 1–3 across 2/4, 3/4, 4/4, 6/8),
 * Custom Mode measure builder, live SVG notation, and lookahead Web Audio playback.
 */
export function RhythmTrainerPage() {
  const [mode, setMode] = useState<TrainerMode>('preset');
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [level, setLevel] = useState<DifficultyLevel>(1);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('4-4-l1-quarters');
  const [customEvents, setCustomEvents] = useState<RhythmEvent[]>([]);

  const [bpm, setBpm] = useState(96);
  const [metronomeEnabled, setMetronomeEnabled] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeEventIndex, setActiveEventIndex] = useState<number | null>(null);
  const [currentBeatInBar, setCurrentBeatInBar] = useState<number | null>(null);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const tapTempoRef = useRef(createTapTempo());

  const presets = useMemo(
    () => getPresetsFor(timeSignature, level),
    [timeSignature, level],
  );

  // Keep selectedPresetId valid when timeSignature or level changes
  const activePreset = useMemo(() => {
    return presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  }, [presets, selectedPresetId]);

  const activePattern: RhythmPattern = useMemo(() => {
    if (mode === 'preset' && activePreset) {
      return activePreset;
    }
    return {
      id: 'custom-measure',
      name: 'Custom Measure',
      timeSignature,
      bars: 1,
      events: customEvents,
    };
  }, [mode, activePreset, timeSignature, customEvents]);

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    setIsPlaying(false);
    setActiveEventIndex(null);
    setCurrentBeatInBar(null);
  }, []);

  // Initialize lookahead scheduler once
  useEffect(() => {
    const scheduler = new LookaheadScheduler({
      bpm,
      timeSignature,
      metronomeEnabled,
      loop: loopEnabled,
      pattern: activePattern,
      onScheduleBeat: (event, ctx) => {
        const delayMs = Math.max(0, (event.time - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (scheduler.isRunning()) {
            setCurrentBeatInBar(event.beatInBar);
          }
        }, delayMs);
      },
      onActiveEventChange: (index) => {
        setActiveEventIndex(index);
      },
      onPlaybackEnd: () => {
        setIsPlaying(false);
        setActiveEventIndex(null);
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

  // Sync pattern and timeSignature updates into scheduler
  useEffect(() => {
    const scheduler = schedulerRef.current;
    if (!scheduler) return;
    if (scheduler.isRunning()) {
      stopPlayback();
    }
    scheduler.setPattern(activePattern);
  }, [activePattern, stopPlayback]);

  const handlePlay = async () => {
    const scheduler = schedulerRef.current;
    if (!scheduler || activePattern.events.length === 0) return;
    scheduler.setPattern(activePattern);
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

  const handleTimeSignatureChange = (ts: TimeSignature) => {
    setTimeSignature(ts);
    setCustomEvents([]);
    const nextPresets = getPresetsFor(ts, level);
    if (nextPresets[0]) {
      setSelectedPresetId(nextPresets[0].id);
    }
  };

  const handleLevelChange = (nextLevel: DifficultyLevel) => {
    setLevel(nextLevel);
    const nextPresets = getPresetsFor(timeSignature, nextLevel);
    if (nextPresets[0]) {
      setSelectedPresetId(nextPresets[0].id);
    }
  };

  const handleAddFigure = (figure: RhythmFigure) => {
    const { quartersPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
    const used = customEvents.reduce((sum, ev) => sum + ev.durationBeats, 0);
    const candidate = makeRhythmEvent(figure, used === 0);
    if (used + candidate.durationBeats <= quartersPerBar + 0.001) {
      setCustomEvents((prev) => [...prev, candidate]);
    }
  };

  const handleUndoCustom = () => {
    setCustomEvents((prev) => prev.slice(0, -1));
  };

  const handleClearCustom = () => {
    setCustomEvents([]);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              Rhythm Trainer
            </h1>
            <p className="text-sm text-slate-400">
              Listen, follow the live notation, and internalize each rhythmic figure.
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            Phase 1 · Rhythm
          </span>
        </header>

        <RhythmNotation
          events={activePattern.events}
          timeSignature={activePattern.timeSignature}
          activeEventIndex={activeEventIndex}
          title={activePattern.name}
        />

        <TransportControls
          isPlaying={isPlaying}
          bpm={bpm}
          metronomeEnabled={metronomeEnabled}
          loopEnabled={loopEnabled}
          timeSignature={timeSignature}
          currentBeatInBar={currentBeatInBar}
          canPlay={activePattern.events.length > 0}
          onPlay={handlePlay}
          onStop={stopPlayback}
          onBpmChange={handleBpmChange}
          onTapTempo={handleTapTempo}
          onToggleMetronome={handleToggleMetronome}
          onToggleLoop={handleToggleLoop}
        />

        <PresetControls
          mode={mode}
          timeSignature={timeSignature}
          level={level}
          presets={presets}
          selectedPresetId={activePreset?.id ?? ''}
          onModeChange={setMode}
          onTimeSignatureChange={handleTimeSignatureChange}
          onLevelChange={handleLevelChange}
          onSelectPreset={setSelectedPresetId}
        />

        {mode === 'custom' && (
          <CustomRhythmBuilder
            timeSignature={timeSignature}
            events={customEvents}
            onAddFigure={handleAddFigure}
            onUndo={handleUndoCustom}
            onClear={handleClearCustom}
          />
        )}
      </div>
    </main>
  );
}
