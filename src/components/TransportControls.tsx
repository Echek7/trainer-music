import { MAX_BPM, MIN_BPM, TIME_SIGNATURE_SPECS } from '../audio';
import type { TimeSignature } from '../types';

interface TransportControlsProps {
  isPlaying: boolean;
  bpm: number;
  metronomeEnabled: boolean;
  loopEnabled: boolean;
  timeSignature: TimeSignature;
  currentBeatInBar: number | null;
  canPlay: boolean;
  onPlay: () => void;
  onStop: () => void;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
  onToggleMetronome: () => void;
  onToggleLoop: () => void;
}

/**
 * Transport bar with Play, Stop, Repeat (loop), Metronome toggle,
 * BPM slider (40–200), Tap Tempo, and live beat indicator.
 */
export function TransportControls({
  isPlaying,
  bpm,
  metronomeEnabled,
  loopEnabled,
  timeSignature,
  currentBeatInBar,
  canPlay,
  onPlay,
  onStop,
  onBpmChange,
  onTapTempo,
  onToggleMetronome,
  onToggleLoop,
}: TransportControlsProps) {
  const { beatsPerBar } = TIME_SIGNATURE_SPECS[timeSignature];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-5">
      {/* Beat indicator + BPM readout */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2" aria-label="Beat indicator">
          {Array.from({ length: beatsPerBar }, (_, i) => {
            const isCurrent = currentBeatInBar === i;
            const isDownbeat = i === 0;
            const isCompoundAccent = timeSignature === '6/8' && i === 3;
            return (
              <span
                key={i}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-mono font-bold transition-all ${
                  isCurrent
                    ? isDownbeat
                      ? 'bg-emerald-400 text-slate-950 scale-110 shadow-lg shadow-emerald-500/30'
                      : 'bg-sky-400 text-slate-950 scale-105'
                    : isDownbeat || isCompoundAccent
                      ? 'bg-slate-800 text-slate-200 border border-slate-700'
                      : 'bg-slate-950 text-slate-500 border border-slate-800'
                }`}
              >
                {i + 1}
              </span>
            );
          })}
        </div>

        <div className="flex items-baseline gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-2">
          <span className="text-3xl font-mono font-bold text-emerald-400">
            {bpm}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            BPM
          </span>
        </div>
      </div>

      {/* BPM Slider + Tap Tempo */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 space-y-1.5">
          <input
            id="bpm-slider"
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => onBpmChange(Number(e.target.value))}
            aria-label="Tempo in BPM"
            className="w-full h-2 accent-emerald-400 cursor-pointer"
          />
          <div className="flex justify-between text-xs font-mono text-slate-500">
            <span>{MIN_BPM} BPM</span>
            <span>{MAX_BPM} BPM</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onTapTempo}
          className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700 active:scale-[0.98] transition"
        >
          Tap Tempo
        </button>
      </div>

      {/* Primary Transport & Toggles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onPlay}
          disabled={isPlaying || !canPlay}
          className="min-h-[48px] rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition"
        >
          Play
        </button>

        <button
          type="button"
          onClick={onStop}
          disabled={!isPlaying}
          className="min-h-[48px] rounded-xl bg-rose-500 px-4 py-3 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition"
        >
          Stop
        </button>

        <button
          type="button"
          onClick={onToggleLoop}
          aria-pressed={loopEnabled}
          className={`min-h-[48px] rounded-xl border px-4 py-3 text-sm font-semibold active:scale-[0.98] transition ${
            loopEnabled
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800'
          }`}
        >
          Repeat: {loopEnabled ? 'On' : 'Off'}
        </button>

        <button
          type="button"
          onClick={onToggleMetronome}
          aria-pressed={metronomeEnabled}
          className={`min-h-[48px] rounded-xl border px-4 py-3 text-sm font-semibold active:scale-[0.98] transition ${
            metronomeEnabled
              ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
              : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800'
          }`}
        >
          Click: {metronomeEnabled ? 'On' : 'Off'}
        </button>
      </div>
    </section>
  );
}
