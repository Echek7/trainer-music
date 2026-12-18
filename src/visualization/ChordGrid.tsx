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
      className="grid grid-cols-1 divide-y divide-slate-800/80 border border-slate-800/90 bg-slate-950/50 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4"
      role="grid"
      aria-label="Chord chart measures"
    >
      {measures.map((measure, mIdx) => {
        const isCurrentBar = activeMeasureIndex === mIdx;

        return (
          <div
            key={measure.measureNumber}
            className={`relative flex min-h-[84px] flex-col justify-between border-b border-r border-slate-800/90 px-3 py-2 transition-colors ${
              isCurrentBar ? 'bg-amber-500/10' : 'bg-transparent'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span className={isCurrentBar ? 'text-amber-300' : ''}>
                {measure.measureNumber}
              </span>
              {onEditMeasure && (
                <button
                  type="button"
                  onClick={() => onEditMeasure(mIdx)}
                  className="text-slate-500 hover:text-slate-200"
                >
                  Editar
                </button>
              )}
            </div>

            <div className="mt-1 flex flex-nowrap items-baseline gap-2 overflow-x-auto">
              {measure.slots.map((slot, sIdx) => {
                const slotKey = `${measure.measureNumber}-${sIdx}-${slot.chord.id}`;
                const isPlayingSlot = isCurrentBar && activeSlotIndex === sIdx;
                const isSelectedSlot = selectedSlotKey === slotKey;

                return (
                  <button
                    key={slotKey}
                    type="button"
                    style={{ flexGrow: Math.max(1, slot.durationBeats) }}
                    onClick={() => {
                      onSelectSlot(mIdx, sIdx, slot);
                      onPlayChord(slot.chord);
                    }}
                    className={`group flex min-w-0 items-baseline justify-between gap-1.5 border-b-2 pb-1 text-left transition-colors ${
                      isPlayingSlot
                        ? 'border-emerald-400 text-emerald-300'
                        : isSelectedSlot
                          ? 'border-sky-400 text-white'
                          : 'border-transparent text-slate-100 hover:border-slate-600'
                    }`}
                    title={`${slot.chord.symbol} (${slot.durationBeats} tiempos)`}
                  >
                    <span className="truncate text-lg font-semibold tracking-tight">
                      {slot.chord.symbol}
                    </span>
                    {measure.slots.length > 1 && (
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {slot.durationBeats}t
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}