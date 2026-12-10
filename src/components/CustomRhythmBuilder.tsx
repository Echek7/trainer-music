import { TIME_SIGNATURE_SPECS } from '../audio';
import { RHYTHM_FIGURE_CATALOG } from '../data/rhythms';
import type { RhythmEvent, RhythmFigure, TimeSignature } from '../types';
import { RhythmFigureIcon } from '../visualization';

interface CustomRhythmBuilderProps {
  timeSignature: TimeSignature;
  events: RhythmEvent[];
  onAddFigure: (figure: RhythmFigure) => void;
  onUndo: () => void;
  onClear: () => void;
}

const NOTE_PALETTE: RhythmFigure[] = [
  'whole',
  'dotted_half',
  'half',
  'dotted_quarter',
  'quarter',
  'dotted_eighth',
  'eighth',
  'sixteenth',
];

const REST_PALETTE: RhythmFigure[] = [
  'whole_rest',
  'half_rest',
  'quarter_rest',
  'eighth_rest',
  'sixteenth_rest',
];

/**
 * Interactive Custom Mode palette allowing the user to compose a measure
 * in the active time signature with beat-capacity validation, Undo, and Clear.
 */
export function CustomRhythmBuilder({
  timeSignature,
  events,
  onAddFigure,
  onUndo,
  onClear,
}: CustomRhythmBuilderProps) {
  const { quartersPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
  const usedBeats = events.reduce((sum, ev) => sum + ev.durationBeats, 0);
  const remainingBeats = Math.max(0, Number((quartersPerBar - usedBeats).toFixed(4)));
  const isComplete = Math.abs(remainingBeats) < 0.001;
  const progressPct = Math.min(100, (usedBeats / quartersPerBar) * 100);

  const renderPaletteButton = (figure: RhythmFigure) => {
    const meta = RHYTHM_FIGURE_CATALOG[figure];
    const fits = meta.durationBeats <= remainingBeats + 0.001;

    return (
      <button
        key={figure}
        type="button"
        onClick={() => onAddFigure(figure)}
        disabled={!fits}
        title={`${meta.label} (${meta.durationBeats} beat${meta.durationBeats === 1 ? '' : 's'})`}
        className="min-h-[68px] flex flex-col items-center justify-center rounded-xl border border-slate-700 bg-slate-950/70 px-2 py-2 text-slate-100 hover:border-emerald-500/70 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed active:scale-[0.97] transition"
      >
        <RhythmFigureIcon figure={figure} className="w-7 h-9" />
        <span className="mt-1 text-[11px] font-mono text-slate-400">
          {meta.shortLabel}
        </span>
      </button>
    );
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Custom Measure Builder ({timeSignature})
          </h2>
          <p className="text-xs text-slate-400">
            {isComplete
              ? 'Measure complete — press Play to hear it!'
              : `${remainingBeats} quarter-note beat${remainingBeats === 1 ? '' : 's'} remaining`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={events.length === 0}
            className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={events.length === 0}
            className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Beat Capacity Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
        <div
          className={`h-full transition-all duration-200 ${
            isComplete ? 'bg-emerald-400' : 'bg-sky-400'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Notes Palette */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Notes
        </span>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {NOTE_PALETTE.map(renderPaletteButton)}
        </div>
      </div>

      {/* Rests Palette */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Rests
        </span>
        <div className="grid grid-cols-5 gap-2">
          {REST_PALETTE.map(renderPaletteButton)}
        </div>
      </div>
    </section>
  );
}
