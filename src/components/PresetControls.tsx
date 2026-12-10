import type { DifficultyLevel } from '../data/rhythms';
import type { RhythmPattern, TimeSignature } from '../types';

export type TrainerMode = 'preset' | 'custom';

interface PresetControlsProps {
  mode: TrainerMode;
  timeSignature: TimeSignature;
  level: DifficultyLevel;
  presets: RhythmPattern[];
  selectedPresetId: string;
  onModeChange: (mode: TrainerMode) => void;
  onTimeSignatureChange: (ts: TimeSignature) => void;
  onLevelChange: (level: DifficultyLevel) => void;
  onSelectPreset: (id: string) => void;
}

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];

const LEVEL_LABELS: Record<DifficultyLevel, string> = {
  1: 'Level 1 · Beginner',
  2: 'Level 2 · Intermediate',
  3: 'Level 3 · Advanced',
};

/**
 * Controls for switching between Preset and Custom mode, selecting Time Signature,
 * choosing Difficulty Level (1–3), and stepping through progressive preset exercises.
 */
export function PresetControls({
  mode,
  timeSignature,
  level,
  presets,
  selectedPresetId,
  onModeChange,
  onTimeSignatureChange,
  onLevelChange,
  onSelectPreset,
}: PresetControlsProps) {
  const currentIndex = Math.max(
    0,
    presets.findIndex((p) => p.id === selectedPresetId),
  );
  const canPrev = currentIndex > 0;
  const canNext = currentIndex < presets.length - 1;

  const handlePrev = () => {
    if (canPrev) {
      onSelectPreset(presets[currentIndex - 1].id);
    }
  };

  const handleNext = () => {
    if (canNext) {
      onSelectPreset(presets[currentIndex + 1].id);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-4">
      {/* Mode & Time Signature Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800"
          role="tablist"
          aria-label="Practice mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'preset'}
            onClick={() => onModeChange('preset')}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === 'preset'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Presets
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'custom'}
            onClick={() => onModeChange('custom')}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === 'custom'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Custom Mode
          </button>
        </div>

        <div
          className="grid grid-cols-4 gap-2"
          role="group"
          aria-label="Time signature"
        >
          {TIME_SIGNATURES.map((ts) => (
            <button
              key={ts}
              type="button"
              onClick={() => onTimeSignatureChange(ts)}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-mono font-bold transition ${
                timeSignature === ts
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {ts}
            </button>
          ))}
        </div>
      </div>

      {/* Level & Compact Dropdown Exercise Selector (visible in Preset mode) */}
      {mode === 'preset' && (
        <div className="space-y-3 pt-1 border-t border-slate-800/80">
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            role="group"
            aria-label="Difficulty level"
          >
            {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onLevelChange(lvl)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  level === lvl
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canPrev}
              aria-label="Previous exercise"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-lg font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed active:scale-[0.97] transition"
            >
              &lt;
            </button>

            <select
              aria-label="Select rhythm exercise"
              value={presets[currentIndex]?.id ?? ''}
              onChange={(e) => onSelectPreset(e.target.value)}
              className="min-h-[48px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-100 focus:border-emerald-500 focus:outline-none cursor-pointer"
            >
              {presets.map((preset, idx) => (
                <option key={preset.id} value={preset.id}>
                  {idx + 1}. {preset.name} ({preset.bars} bars)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canNext}
              aria-label="Next exercise"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-lg font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed active:scale-[0.97] transition"
            >
              &gt;
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
