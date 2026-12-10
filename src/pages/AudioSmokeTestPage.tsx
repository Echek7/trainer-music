import { useEffect, useRef, useState } from 'react';
import {
  LookaheadScheduler,
  MAX_BPM,
  MIN_BPM,
  createTapTempo,
  playSynthTone,
} from '../audio';

/**
 * Minimal Step 1 smoke test harness for verifying the Web Audio API
 * lookahead scheduler, metronome click, and synth tone engine.
 */
export function AudioSmokeTestPage() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(100);
  const [metronomeEnabled, setMetronomeEnabled] = useState(true);
  const [currentBeat, setCurrentBeat] = useState<number | null>(null);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const tapTempoRef = useRef(createTapTempo());

  useEffect(() => {
    const scheduler = new LookaheadScheduler({
      bpm,
      timeSignature: '4/4',
      metronomeEnabled,
      onScheduleBeat: (event, ctx) => {
        // Schedule a short synth tone on each beat so both audio engines are exercised.
        const freq = event.beatInBar === 0 ? 523.25 : 392.0; // C5 on beat 1, G4 on 2-4
        playSynthTone(ctx, event.time, freq, 0.12, { gain: 0.18 });
        setCurrentBeat(event.beatInBar + 1);
      },
    });
    schedulerRef.current = scheduler;

    return () => {
      scheduler.stop();
      schedulerRef.current = null;
    };
    // Intentionally initialize scheduler once on mount; live updates use setter methods.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePlay = async () => {
    const scheduler = schedulerRef.current;
    if (!scheduler) return;
    await scheduler.start();
    setIsPlaying(true);
  };

  const handleStop = () => {
    const scheduler = schedulerRef.current;
    if (!scheduler) return;
    scheduler.stop();
    setIsPlaying(false);
    setCurrentBeat(null);
  };

  const handleBpmChange = (nextBpm: number) => {
    setBpm(nextBpm);
    schedulerRef.current?.setBpm(nextBpm);
  };

  const handleTapTempo = () => {
    const tappedBpm = tapTempoRef.current.tap();
    if (tappedBpm !== null) {
      handleBpmChange(tappedBpm);
    }
  };

  const handleMetronomeToggle = () => {
    const next = !metronomeEnabled;
    setMetronomeEnabled(next);
    schedulerRef.current?.setMetronomeEnabled(next);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Rhythm Trainer — Step 1 Audio Smoke Test
          </h1>
          <p className="text-sm text-slate-400">
            Web Audio API lookahead scheduler &amp; synth engine check (4/4)
          </p>
        </header>

        <div className="flex items-center justify-between rounded-xl bg-slate-950/70 px-4 py-3 border border-slate-800">
          <span className="text-sm text-slate-400">Tempo</span>
          <span className="text-2xl font-mono font-bold text-emerald-400">
            {bpm} <span className="text-xs font-normal text-slate-400">BPM</span>
          </span>
          <span className="text-xs font-mono text-slate-400">
            Beat: {currentBeat ?? '—'}
          </span>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="bpm-slider"
            className="flex justify-between text-xs text-slate-400"
          >
            <span>{MIN_BPM} BPM</span>
            <span>{MAX_BPM} BPM</span>
          </label>
          <input
            id="bpm-slider"
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => handleBpmChange(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handlePlay}
            disabled={isPlaying}
            className="rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Play
          </button>
          <button
            type="button"
            onClick={handleStop}
            disabled={!isPlaying}
            className="rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Stop
          </button>
          <button
            type="button"
            onClick={handleTapTempo}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition"
          >
            Tap Tempo
          </button>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 cursor-pointer">
          <span className="text-sm font-medium text-slate-200">
            Metronome Click
          </span>
          <input
            type="checkbox"
            checked={metronomeEnabled}
            onChange={handleMetronomeToggle}
            className="h-4 w-4 accent-emerald-400 cursor-pointer"
          />
        </label>
      </section>
    </main>
  );
}
