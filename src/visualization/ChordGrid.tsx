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

function isRestSlot(slot: ChartChordSlot): boolean {
  return Boolean(slot.isRest || slot.kind === 'rest');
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
        const barlineClasses = [
          measure.repeatStart ? 'border-l-2 border-l-emerald-400/80' : '',
          measure.repeatEnd ? 'border-r-2 border-r-emerald-400/80' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <div
            key={measure.measureNumber}
            className={`relative flex min-h-[88px] flex-col justify-between border-b border-r border-slate-800/90 px-3 py-2 transition-colors ${barlineClasses} ${
              isCurrentBar ? 'bg-amber-500/10' : 'bg-transparent'
            }`}
          >
            {/* Cabecera: número de compás, sección, casilla (volta) y editar */}
            <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-slate-500">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={isCurrentBar ? 'text-amber-300' : ''}>
                  {measure.measureNumber}
                </span>
                {measure.sectionLabel && (
                  <span className="rounded bg-emerald-500/15 px-1 text-emerald-300 font-semibold">
                    {measure.sectionLabel}
                  </span>
                )}
                {measure.volta && (
                  <span className="border-t border-l border-sky-400/80 px-1 text-sky-300 leading-tight">
                    {measure.volta}.
                  </span>
                )}
                {measure.repeatStart && (
                  <span className="text-emerald-400/90" title="Inicio de repetición">
                    |:
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {measure.repeatEnd && (
                  <span className="text-emerald-400/90" title="Fin de repetición">
                    :|
                  </span>
                )}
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
            </div>

            {/* Contenido del compás: % o slots de acordes / N.C. */}
            {measure.isRepeatMeasure ? (
              <div className="mt-1 flex flex-1 items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const firstSlot = measure.slots[0];
                    if (firstSlot) {
                      onSelectSlot(mIdx, 0, firstSlot);
                      if (!isRestSlot(firstSlot)) {
                        onPlayChord(firstSlot.chord);
                      }
                    }
                  }}
                  className={`flex h-9 w-12 items-center justify-center rounded border text-xl font-mono transition ${
                    isCurrentBar
                      ? 'border-emerald-400/60 text-emerald-300'
                      : 'border-slate-800/80 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                  title="Repetir compás anterior (%)"
                >
                  %
                </button>
              </div>
            ) : (
              <div className="mt-1 flex flex-nowrap items-baseline gap-2 overflow-x-auto">
                {measure.slots.map((slot, sIdx) => {
                  const isRest = isRestSlot(slot);
                  const slotKey = `${measure.measureNumber}-${sIdx}-${slot.chord.id}`;
                  const isPlayingSlot = isCurrentBar && activeSlotIndex === sIdx;
                  const isSelectedSlot = selectedSlotKey === slotKey;
                  const label = isRest ? 'N.C.' : slot.chord.symbol;

                  return (
                    <button
                      key={slotKey}
                      type="button"
                      style={{ flexGrow: Math.max(1, slot.durationBeats) }}
                      onClick={() => {
                        onSelectSlot(mIdx, sIdx, slot);
                        if (!isRest) {
                          onPlayChord(slot.chord);
                        }
                      }}
                      className={`group flex min-w-0 items-baseline justify-between gap-1.5 border-b-2 pb-1 text-left transition-colors ${
                        isPlayingSlot
                          ? 'border-emerald-400 text-emerald-300'
                          : isSelectedSlot
                            ? 'border-sky-400 text-white'
                            : isRest
                              ? 'border-transparent text-amber-300/80 hover:border-slate-600'
                              : 'border-transparent text-slate-100 hover:border-slate-600'
                      }`}
                      title={`${label} (${slot.durationBeats} tiempos)`}
                    >
                      <span className="truncate text-lg font-semibold tracking-tight">
                        {label}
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
            )}
          </div>
        );
      })}
    </div>
  );
}