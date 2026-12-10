import type { MelodicSubdivision } from '../audio';
import { MELODIC_PATTERNS } from '../data/melodicPatterns';
import {
  MODES,
  ROOT_NOTES,
  SCALES,
  getScaleNotes,
  getSemitoneSteps,
} from '../data/scalesAndModes';
import type { NoteName } from '../types';

export interface ScaleOrModeSelection {
  kind: 'scale' | 'mode';
  id: string;
}

interface MelodicControlsProps {
  root: NoteName;
  scaleOrMode: ScaleOrModeSelection;
  patternId: string;
  subdivision: MelodicSubdivision;
  onRootChange: (root: NoteName) => void;
  onScaleOrModeChange: (sel: ScaleOrModeSelection) => void;
  onPatternChange: (patternId: string) => void;
  onSubdivisionChange: (subdivision: MelodicSubdivision) => void;
}

const SUBDIVISION_OPTIONS: { value: MelodicSubdivision; label: string }[] = [
  { value: 'quarter', label: 'Quarter' },
  { value: 'eighth', label: 'Eighth' },
  { value: 'triplet', label: 'Triplet' },
  { value: 'sixteenth', label: 'Sixteenth' },
];

/**
 * Phase 2 control panel for Root Note, Scale/Mode, Melodic Pattern, and Subdivision.
 */
export function MelodicControls({
  root,
  scaleOrMode,
  patternId,
  subdivision,
  onRootChange,
  onScaleOrModeChange,
  onPatternChange,
  onSubdivisionChange,
}: MelodicControlsProps) {
  const activeScale =
    scaleOrMode.kind === 'scale'
      ? SCALES.find((s) => s.id === scaleOrMode.id) ?? SCALES[0]
      : undefined;
  const activeMode =
    scaleOrMode.kind === 'mode'
      ? MODES.find((m) => m.id === scaleOrMode.id) ?? MODES[0]
      : undefined;

  const intervals = activeScale?.intervals ?? activeMode?.intervals ?? [];
  const degreeLabels = activeScale?.degreeLabels;
  const resolvedNotes = getScaleNotes(root, intervals, degreeLabels);
  const steps = getSemitoneSteps(intervals);

  const patternIdx = Math.max(
    0,
    MELODIC_PATTERNS.findIndex((p) => p.id === patternId),
  );
  const activePattern = MELODIC_PATTERNS[patternIdx] ?? MELODIC_PATTERNS[0];

  const encodedSelection = `${scaleOrMode.kind}:${scaleOrMode.id}`;

  const handleScaleSelect = (value: string) => {
    const [kind, id] = value.split(':') as ['scale' | 'mode', string];
    onScaleOrModeChange({ kind, id });
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-5">
      {/* 12 Root Notes */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Root Note
        </span>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {ROOT_NOTES.map((note) => (
            <button
              key={note}
              type="button"
              onClick={() => onRootChange(note)}
              className={`min-h-[44px] rounded-xl border text-sm font-mono font-bold transition ${
                root === note
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {note}
            </button>
          ))}
        </div>
      </div>

      {/* Scale / Mode & Info */}
      <div className="space-y-2.5">
        <label
          htmlFor="scale-mode-select"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Scale or Church Mode
        </label>
        <select
          id="scale-mode-select"
          value={encodedSelection}
          onChange={(e) => handleScaleSelect(e.target.value)}
          className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-100 focus:border-emerald-500 focus:outline-none cursor-pointer"
        >
          <optgroup label="Core Scales">
            {SCALES.map((s) => (
              <option key={s.id} value={`scale:${s.id}`}>
                {root} {s.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Church Modes">
            {MODES.map((m) => (
              <option key={m.id} value={`mode:${m.id}`}>
                {root} {m.name} (Degree {m.degree})
              </option>
            ))}
          </optgroup>
        </select>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
          <span className="text-slate-400">
            Notes:{' '}
            <strong className="font-mono text-slate-100">
              {resolvedNotes.map((n) => n.note).join(' · ')}
            </strong>
          </span>
          <span className="text-slate-400">
            Formula:{' '}
            <strong className="font-mono text-sky-300">
              {resolvedNotes.map((n) => n.degreeLabel).join(' ')}
            </strong>
          </span>
          <span className="text-slate-400">
            Steps:{' '}
            <strong className="font-mono text-slate-300">
              {steps.join('-')}
            </strong>
          </span>
          {activeMode?.characteristicNote && (
            <span className="text-slate-400">
              Characteristic:{' '}
              <strong className="font-mono text-emerald-300">
                {activeMode.characteristicNote}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Melodic / Interval Pattern */}
      <div className="space-y-2">
        <label
          htmlFor="pattern-select"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Melodic / Interval Pattern
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={patternIdx <= 0}
            onClick={() => onPatternChange(MELODIC_PATTERNS[patternIdx - 1].id)}
            aria-label="Previous pattern"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-lg font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            &lt;
          </button>

          <select
            id="pattern-select"
            value={activePattern.id}
            onChange={(e) => onPatternChange(e.target.value)}
            className="min-h-[48px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-100 focus:border-emerald-500 focus:outline-none cursor-pointer"
          >
            {MELODIC_PATTERNS.map((p, idx) => (
              <option key={p.id} value={p.id}>
                {idx + 1}. {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={patternIdx >= MELODIC_PATTERNS.length - 1}
            onClick={() => onPatternChange(MELODIC_PATTERNS[patternIdx + 1].id)}
            aria-label="Next pattern"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-lg font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            &gt;
          </button>
        </div>
        {activePattern.description && (
          <p className="text-xs text-slate-400">{activePattern.description}</p>
        )}
      </div>

      {/* Rhythmic Subdivision */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Rhythmic Subdivision
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SUBDIVISION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSubdivisionChange(opt.value)}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                subdivision === opt.value
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
