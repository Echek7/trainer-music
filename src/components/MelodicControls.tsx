import type { MelodicSubdivision } from '../audio';
import type { CustomPatternMode } from '../data/melodicPatterns';
import { MELODIC_PATTERNS } from '../data/melodicPatterns';
import {
  MODES,
  ROOT_OPTIONS,
  SCALES,
  SCALE_CHARACTERISTICS,
  getScaleNotes,
  getSemitoneSteps,
} from '../data/scalesAndModes';
import type { NoteName, TimeSignature } from '../types';

export interface ScaleOrModeSelection {
  kind: 'scale' | 'mode';
  id: string;
}

export type PatternSourceMode = 'preset' | 'custom';

interface MelodicControlsProps {
  root: NoteName;
  scaleOrMode: ScaleOrModeSelection;
  patternMode: PatternSourceMode;
  patternId: string;
  customDegrees: number[];
  customMode: CustomPatternMode;
  subdivision: MelodicSubdivision;
  timeSignature: TimeSignature;
  roundTrip: boolean;
  onRootChange: (root: NoteName) => void;
  onScaleOrModeChange: (sel: ScaleOrModeSelection) => void;
  onPatternModeChange: (mode: PatternSourceMode) => void;
  onPatternChange: (patternId: string) => void;
  onCustomModeChange: (mode: CustomPatternMode) => void;
  onAddCustomDegree: (degree: number) => void;
  onUndoCustomDegree: () => void;
  onClearCustomDegrees: () => void;
  onSubdivisionChange: (subdivision: MelodicSubdivision) => void;
  onTimeSignatureChange: (ts: TimeSignature) => void;
  onToggleRoundTrip: () => void;
}

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];

const SUBDIVISION_OPTIONS: { value: MelodicSubdivision; label: string }[] = [
  { value: 'quarter', label: 'Quarter' },
  { value: 'eighth', label: 'Eighth' },
  { value: 'triplet', label: 'Triplet' },
  { value: 'sixteenth', label: 'Sixteenth' },
];

/**
 * Phase 2 control panel for Root Note, Scale/Mode (with theory clarity),
 * Preset or Custom Degree Pattern, 2-octave Round-Trip, and Subdivision.
 */
export function MelodicControls({
  root,
  scaleOrMode,
  patternMode,
  patternId,
  customDegrees,
  customMode,
  subdivision,
  timeSignature,
  roundTrip,
  onRootChange,
  onScaleOrModeChange,
  onPatternModeChange,
  onPatternChange,
  onCustomModeChange,
  onAddCustomDegree,
  onUndoCustomDegree,
  onClearCustomDegrees,
  onSubdivisionChange,
  onTimeSignatureChange,
  onToggleRoundTrip,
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
  const degreeLabels = activeScale?.degreeLabels ?? activeMode?.degreeLabels;
  const resolvedNotes = getScaleNotes(root, intervals, degreeLabels);
  const steps = getSemitoneSteps(intervals);
  const characteristic =
    activeMode?.characteristicNote ??
    (activeScale ? SCALE_CHARACTERISTICS[activeScale.id] : undefined);

  const patternIdx = Math.max(
    0,
    MELODIC_PATTERNS.findIndex((p) => p.id === patternId),
  );
  const activePattern = MELODIC_PATTERNS[patternIdx] ?? MELODIC_PATTERNS[0];

  const encodedSelection = `${scaleOrMode.kind}:${scaleOrMode.id}`;

  const activeOption =
    ROOT_OPTIONS.find(
      (opt) =>
        opt.defaultNote === root ||
        opt.sharpNote === root ||
        opt.flatNote === root,
    ) ?? null;

  const hasEnharmonicPair = Boolean(
    activeOption?.sharpNote &&
      activeOption?.flatNote &&
      activeOption.sharpNote !== activeOption.flatNote,
  );

  const handleScaleSelect = (value: string) => {
    const [kind, id] = value.split(':') as ['scale' | 'mode', string];
    onScaleOrModeChange({ kind, id });
  };

  // Degree buttons for Custom Pattern (1..scaleLen plus 8 for octave)
  const degreeButtons = [
    ...Array.from({ length: intervals.length }, (_, i) => i + 1),
    8,
  ];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-5">
      {/* 12 Root Notes */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Root Note
          </span>

          {hasEnharmonicPair && activeOption && (
            <div
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/90 px-2 py-1 text-xs"
              role="group"
              aria-label="Enharmonic spelling"
            >
              <span className="text-[11px] text-slate-400">Enarmónico:</span>
              <button
                type="button"
                onClick={() => onRootChange(activeOption.sharpNote!)}
                className={`min-h-[32px] rounded-lg px-2.5 font-mono font-bold transition ${
                  root === activeOption.sharpNote
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {activeOption.sharpNote}
              </button>
              <button
                type="button"
                onClick={() => onRootChange(activeOption.flatNote!)}
                className={`min-h-[32px] rounded-lg px-2.5 font-mono font-bold transition ${
                  root === activeOption.flatNote
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {activeOption.flatNote}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {ROOT_OPTIONS.map((opt) => {
            const isSelected =
              root === opt.defaultNote ||
              root === opt.sharpNote ||
              root === opt.flatNote;
            const buttonLabel = isSelected ? root : opt.label;

            return (
              <button
                key={opt.pitchClass}
                type="button"
                onClick={() => onRootChange(opt.defaultNote)}
                className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-mono font-bold transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {buttonLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scale / Mode & Theory Info */}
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

        <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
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
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-slate-400">
              Step intervals (semitones between consecutive notes):{' '}
              <strong className="font-mono text-slate-200">
                {steps.join('-')}
              </strong>
            </span>
            {characteristic && (
              <span className="text-slate-400">
                Characteristic:{' '}
                <strong className="text-emerald-300">{characteristic}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Melodic / Interval Pattern (Preset or Custom) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Melodic / Interval Pattern
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleRoundTrip}
              aria-pressed={roundTrip}
              className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                roundTrip
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/70 text-slate-400'
              }`}
            >
              2-Octave Round-Trip: {roundTrip ? 'On' : 'Off'}
            </button>

            <div className="grid grid-cols-2 rounded-lg bg-slate-950 p-0.5 border border-slate-800">
              <button
                type="button"
                onClick={() => onPatternModeChange('preset')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition ${
                  patternMode === 'preset'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Presets
              </button>
              <button
                type="button"
                onClick={() => onPatternModeChange('custom')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition ${
                  patternMode === 'custom'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Custom
              </button>
            </div>
          </div>
        </div>

        {patternMode === 'preset' ? (
          <div className="space-y-1.5">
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
                aria-label="Melodic or interval pattern"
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
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:p-4 space-y-3.5">
            {/* Custom Pattern Mode Toggle & Readout/Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Pattern Mode:
                </span>
                <div className="grid grid-cols-2 rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => onCustomModeChange('continuous')}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition ${
                      customMode === 'continuous'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Continuous
                  </button>
                  <button
                    type="button"
                    onClick={() => onCustomModeChange('per_string')}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition ${
                      customMode === 'per_string'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Per String
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onUndoCustomDegree}
                  disabled={customDegrees.length === 0}
                  className="min-h-[36px] rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onClearCustomDegrees}
                  disabled={customDegrees.length === 0}
                  className="min-h-[36px] rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Active Custom Cell Readout */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Custom Cell:
              </span>
              <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-sm font-mono font-bold text-emerald-300">
                {customDegrees.length > 0 ? customDegrees.join(' - ') : 'Empty'}
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs font-mono text-slate-300">
                {customDegrees.length}{' '}
                {customDegrees.length === 1 ? 'step' : 'steps'} in cell
              </span>
            </div>

            {/* Tap-to-add Degree Palette */}
            <div className="space-y-1.5">
              <span className="block text-xs text-slate-400">
                Tap scale degrees to append to your cell:
              </span>
              <div className="flex flex-wrap gap-2">
                {degreeButtons.map((deg) => {
                  const degreeNote =
                    deg === 8
                      ? resolvedNotes[0]?.note
                      : resolvedNotes[deg - 1]?.note;
                  return (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onAddCustomDegree(deg)}
                      className="min-h-[48px] min-w-[52px] flex flex-col items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-100 hover:border-emerald-500/70 hover:bg-slate-800 active:scale-[0.97] transition"
                    >
                      <span className="text-sm font-mono font-bold">
                        {deg === 8 ? '8 (Oct)' : deg}
                      </span>
                      {degreeNote && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {degreeNote}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rhythmic Subdivision & Time Signature */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Time Signature
          </span>
          <div className="grid grid-cols-4 gap-2">
            {TIME_SIGNATURES.map((ts) => (
              <button
                key={ts}
                type="button"
                onClick={() => onTimeSignatureChange(ts)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-mono font-bold transition ${
                  timeSignature === ts
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {ts}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}