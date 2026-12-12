import type { ChartChordSlot, ChartMeasure, Chord } from '../types/music';

interface ChordGridProps {
  measures: ChartMeasure[];
  activeMeasureIndex: number | null;
  activeSlotIndex: number | null;
  selectedSlotKey: string | null;
  onSelectSlot: (
    measureIndex: number,
    slotIndex: number,
    slot: ChartChordSlot,
  ) => void;
  onPlayChord: (chord: Chord) => void;
  onEditMeasure?: (measureIndex: number) => void;
}

export function ChordGrid({
  measures,
  activeMeasureIndex,
  activeSlotIndex,
  selectedSlotKey,
  onSelectSlot,
  onPlayChord,
  onEditMeasure,
}: ChordGridProps) {
  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      role="grid"
      aria-label="Chord chart measures"
    >
      {measures.map((measure, mIdx) => {
        const isCurrentBar = activeMeasureIndex === mIdx;

        return (
          <div
            key={measure.measureNumber}
            className={`rounded-xl border p-3 transition-colors ${
              isCurrentBar
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-slate-700 bg-slate-900/70'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span>Compás {measure.measureNumber}</span>
              {onEditMeasure && (
                <button
                  type="button"
                  onClick={() => onEditMeasure(mIdx)}
                  className="rounded px-1.5 py-0.5 text-slate-300 hover:bg-slate-800"
                >
                  Editar
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {measure.slots.map((slot, sIdx) => {
                const slotKey = `${measure.measureNumber}-${sIdx}-${slot.chord.id}`;
                const isPlayingSlot = isCurrentBar && activeSlotIndex === sIdx;
                const isSelectedSlot = selectedSlotKey === slotKey;

                return (
                  <div
                    key={slotKey}
                    style={{ flexGrow: Math.max(1, slot.durationBeats) }}
                    className={`flex min-w-[6.5rem] flex-col justify-between rounded-lg border p-2 transition-colors ${
                      isPlayingSlot
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : isSelectedSlot
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-slate-700/80 bg-slate-800/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSlot(mIdx, sIdx, slot)}
                      className="text-left"
                    >
                      <div className="text-base font-semibold text-white">
                        {slot.chord.symbol}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {slot.durationBeats}{' '}
                        {slot.durationBeats === 1 ? 'tiempo' : 'tiempos'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onPlayChord(slot.chord)}
                      className="mt-2 self-end rounded bg-slate-700/80 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-600"
                    >
                      Escuchar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}