import { useMemo } from 'react';
import { TIME_SIGNATURE_SPECS } from '../audio';
import {
  CHORD_QUALITY_SPECS,
  buildHarmonicOptionsForChord,
  createChord,
} from '../data/chords';
import { ROOT_OPTIONS } from '../data/scalesAndModes';
import type {
  Chart,
  ChartChordSlot,
  ChartMeasure,
  NoteName,
} from '../types/music';
import type { TimeSignature } from '../types/rhythm';
import {
  getMeasureCapacityBeats,
  validateMeasureMetric,
} from '../utils/measureValidation';

interface ChordChartEditorProps {
  chart: Chart;
  timeSignature: TimeSignature;
  selectedMeasureIndex: number;
  selectedSlotIndex: number;
  onChangeChart: (nextChart: Chart) => void;
  onCreateNewChart: () => void;
  onSelectPosition: (measureIndex: number, slotIndex: number) => void;
  onPreviewChord: (slot: ChartChordSlot) => void;
}

function isRestSlot(slot: ChartChordSlot): boolean {
  return Boolean(slot.isRest || slot.kind === 'rest');
}

function buildSlot(
  root: NoteName,
  quality: string,
  durationBeats: number,
  options?: { isRest?: boolean },
): ChartChordSlot {
  const chord = createChord(root, quality);
  const isRest = Boolean(options?.isRest);
  return {
    chord,
    durationBeats: Math.max(0.5, durationBeats),
    kind: isRest ? 'rest' : 'chord',
    isRest,
    harmonicOptions: buildHarmonicOptionsForChord(chord),
  };
}

function renumberMeasures(measures: ChartMeasure[]): ChartMeasure[] {
  return measures.map((m, idx) => ({
    ...m,
    measureNumber: idx + 1,
  }));
}

export function ChordChartEditor({
  chart,
  timeSignature,
  selectedMeasureIndex,
  selectedSlotIndex,
  onChangeChart,
  onCreateNewChart,
  onSelectPosition,
  onPreviewChord,
}: ChordChartEditorProps) {
  const { quartersPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
  const measureCapacity = getMeasureCapacityBeats(timeSignature);

  const safeMeasureIdx = Math.max(
    0,
    Math.min(selectedMeasureIndex, Math.max(0, chart.measures.length - 1)),
  );
  const activeMeasure = chart.measures[safeMeasureIdx] ?? null;

  const safeSlotIdx = activeMeasure
    ? Math.max(
        0,
        Math.min(selectedSlotIndex, Math.max(0, activeMeasure.slots.length - 1)),
      )
    : 0;
  const activeSlot = activeMeasure?.slots[safeSlotIdx] ?? null;

  const beatHeaders = useMemo(() => {
    const count = Math.max(1, Math.round(quartersPerBar));
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [quartersPerBar]);

  const updateMeasures = (nextMeasures: ChartMeasure[]) => {
    onChangeChart({
      ...chart,
      measures: renumberMeasures(nextMeasures),
    });
  };

  const handleUpdateSlot = (
    measureIdx: number,
    slotIdx: number,
    patch: Partial<{
      root: NoteName;
      quality: string;
      durationBeats: number;
      isRest: boolean;
    }>,
  ) => {
    const measure = chart.measures[measureIdx];
    const slot = measure?.slots[slotIdx];
    if (!measure || !slot) return;

    const nextIsRest = patch.isRest ?? isRestSlot(slot);
    const updated = buildSlot(
      patch.root ?? slot.chord.root,
      patch.quality ?? slot.chord.quality,
      patch.durationBeats ?? slot.durationBeats,
      { isRest: nextIsRest },
    );

    const nextMeasures = chart.measures.map((m, mIdx) => {
      if (mIdx !== measureIdx) return m;
      return {
        ...m,
        slots: m.slots.map((s, sIdx) => (sIdx === slotIdx ? updated : s)),
      };
    });

    updateMeasures(nextMeasures);
    if (!nextIsRest) {
      onPreviewChord(updated);
    }
  };

  const handleSplitHalf = (measureIdx: number, slotIdx: number) => {
    const measure = chart.measures[measureIdx];
    const slot = measure?.slots[slotIdx];
    if (!measure || !slot || slot.durationBeats < 1) return;

    const half = slot.durationBeats / 2;
    const first = buildSlot(slot.chord.root, slot.chord.quality, half, {
      isRest: isRestSlot(slot),
    });
    const second = buildSlot(chart.key || 'C', 'dom7', half);

    const nextSlots = [
      ...measure.slots.slice(0, slotIdx),
      first,
      second,
      ...measure.slots.slice(slotIdx + 1),
    ];

    const nextMeasures = chart.measures.map((m, mIdx) =>
      mIdx === measureIdx ? { ...m, slots: nextSlots } : m,
    );

    updateMeasures(nextMeasures);
    onSelectPosition(measureIdx, slotIdx + 1);
    onPreviewChord(second);
  };

  const handleInsertAfter = (measureIdx: number, slotIdx: number) => {
    const measure = chart.measures[measureIdx];
    if (!measure) return;

    const validation = validateMeasureMetric(measure, timeSignature);
    const free = validation.expectedBeats - validation.actualBeats;
    const newDur = free >= 1 ? 1 : 0.5;
    const inserted = buildSlot(chart.key || 'C', 'maj7', newDur);

    const nextSlots = [
      ...measure.slots.slice(0, slotIdx + 1),
      inserted,
      ...measure.slots.slice(slotIdx + 1),
    ];

    const nextMeasures = chart.measures.map((m, mIdx) =>
      mIdx === measureIdx ? { ...m, slots: nextSlots } : m,
    );

    updateMeasures(nextMeasures);
    onSelectPosition(measureIdx, slotIdx + 1);
    onPreviewChord(inserted);
  };

  const handleDeleteSlot = (measureIdx: number, slotIdx: number) => {
    const measure = chart.measures[measureIdx];
    if (!measure || measure.slots.length <= 1) return;

    const nextSlots = measure.slots.filter((_, sIdx) => sIdx !== slotIdx);
    const nextMeasures = chart.measures.map((m, mIdx) =>
      mIdx === measureIdx ? { ...m, slots: nextSlots } : m,
    );

    updateMeasures(nextMeasures);
    onSelectPosition(measureIdx, Math.max(0, slotIdx - 1));
  };

  const handleAddMeasure = () => {
    const created: ChartMeasure = {
      measureNumber: chart.measures.length + 1,
      slots: [buildSlot(chart.key || 'C', 'maj7', measureCapacity)],
    };
    const nextIdx = chart.measures.length;
    updateMeasures([...chart.measures, created]);
    onSelectPosition(nextIdx, 0);
  };

  const handleDeleteMeasure = (measureIdx: number) => {
    if (chart.measures.length <= 1) return;
    const next = chart.measures.filter((_, idx) => idx !== measureIdx);
    updateMeasures(next);
    onSelectPosition(Math.max(0, Math.min(measureIdx, next.length - 1)), 0);
  };

  return (
    <section
      aria-label="Grid visual de compases y tiempos"
      className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-3 sm:p-4"
    >
      {/* Cabecera compacta */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-100">
            {timeSignature} Chord Chart &amp; Beat Grid
          </span>
          <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
            {chart.measures.length} compases
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCreateNewChart}
            className="min-h-[34px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
          >
            Limpiar chart
          </button>
          <button
            type="button"
            onClick={handleAddMeasure}
            className="min-h-[34px] rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
          >
            + Compás
          </button>
        </div>
      </div>

      {/* Grid de compases lado a lado con regla de tiempos 1..N */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {chart.measures.map((measure, mIdx) => {
          const isMeasureSelected = mIdx === safeMeasureIdx;
          const metric = validateMeasureMetric(measure, timeSignature);

          return (
            <div
              key={`${measure.measureNumber}-${mIdx}`}
              className={`rounded-xl border p-2.5 transition ${
                isMeasureSelected
                  ? 'border-emerald-500/60 bg-slate-950'
                  : 'border-slate-800 bg-slate-950/75'
              }`}
            >
              {/* Título del compás */}
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold uppercase tracking-wider text-slate-400">
                    Compás {mIdx + 1}
                  </span>
                  {measure.sectionLabel && (
                    <span className="rounded bg-emerald-500/15 px-1 font-mono text-emerald-300">
                      {measure.sectionLabel}
                    </span>
                  )}
                  {measure.volta && (
                    <span className="rounded bg-sky-500/15 px-1 font-mono text-sky-300">
                      {measure.volta}.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono ${
                      metric.status === 'ok'
                        ? 'text-emerald-400'
                        : metric.status === 'underflow'
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                    title={`Estado métrico: ${metric.status}`}
                  >
                    {metric.actualBeats}/{metric.expectedBeats}
                  </span>
                  {chart.measures.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMeasure(mIdx)}
                      aria-label={`Eliminar compás ${mIdx + 1}`}
                      className="rounded px-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Regla de pulsos 1, 2, 3, 4 */}
              <div
                className="mb-1.5 grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${beatHeaders.length}, minmax(0, 1fr))`,
                }}
              >
                {beatHeaders.map((b) => (
                  <div
                    key={b}
                    className="rounded bg-slate-900 py-0.5 text-center font-mono text-[10px] font-semibold text-slate-400"
                  >
                    {b}
                  </div>
                ))}
              </div>

              {/* Celdas proporcionales de acordes / N.C. / % + botón + */}
              {measure.isRepeatMeasure ? (
                <div className="flex min-h-[64px] items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/60 text-lg font-mono text-amber-300">
                  %
                </div>
              ) : (
                <div className="flex items-stretch gap-1 min-h-[64px]">
                  {measure.slots.map((slot, sIdx) => {
                    const isSlotSelected =
                      isMeasureSelected && sIdx === safeSlotIdx;
                    const flexWeight = Math.max(0.5, slot.durationBeats);
                    const rest = isRestSlot(slot);
                    const label = rest ? 'N.C.' : slot.chord.symbol;

                    return (
                      <div
                        key={`${mIdx}-${sIdx}-${slot.chord.id}`}
                        style={{ flexGrow: flexWeight, flexBasis: 0 }}
                        className="flex items-stretch gap-1 min-w-0"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPosition(mIdx, sIdx);
                            if (!rest) {
                              onPreviewChord(slot);
                            }
                          }}
                          className={`flex w-full min-w-0 flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition ${
                            isSlotSelected
                              ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-[0_0_0_1px_rgba(52,211,153,0.35)]'
                              : rest
                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:border-amber-400/60'
                                : 'border-slate-700/90 bg-slate-900/90 text-slate-100 hover:border-slate-500'
                          }`}
                        >
                          <span className="truncate text-sm sm:text-base font-bold tracking-tight">
                            {label}
                          </span>
                          <span className="mt-0.5 text-[10px] font-mono text-slate-400">
                            {slot.durationBeats === 0.5
                              ? '½'
                              : `${slot.durationBeats}t`}
                          </span>
                        </button>

                        {/* Botón + entre acordes */}
                        <button
                          type="button"
                          onClick={() => handleInsertAfter(mIdx, sIdx)}
                          title="Añadir acorde después"
                          aria-label={`Añadir acorde después de ${label}`}
                          className="flex w-5 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-slate-700/80 text-[10px] text-slate-400 hover:border-sky-400 hover:text-sky-300 transition"
                        >
                          +
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Barra rápida contextual para la celda seleccionada */}
      {activeMeasure && activeSlot && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">
              Celda activa (c.{safeMeasureIdx + 1}):
            </span>

            <button
              type="button"
              onClick={() =>
                handleUpdateSlot(safeMeasureIdx, safeSlotIdx, {
                  isRest: !isRestSlot(activeSlot),
                })
              }
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-mono font-semibold transition ${
                isRestSlot(activeSlot)
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              N.C.
            </button>

            <select
              aria-label="Nota del acorde"
              value={activeSlot.chord.root}
              onChange={(e) =>
                handleUpdateSlot(safeMeasureIdx, safeSlotIdx, {
                  root: e.target.value as NoteName,
                })
              }
              className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-bold text-emerald-300"
            >
              {ROOT_OPTIONS.map((opt) => (
                <option key={opt.pitchClass} value={opt.defaultNote}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Tipo de acorde"
              value={activeSlot.chord.quality}
              onChange={(e) =>
                handleUpdateSlot(safeMeasureIdx, safeSlotIdx, {
                  quality: e.target.value,
                })
              }
              className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-medium text-slate-100"
            >
              {CHORD_QUALITY_SPECS.map((spec) => (
                <option key={spec.quality} value={spec.quality}>
                  {spec.symbolSuffix || 'maj'} — {spec.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
              {[0.5, 1, 2, 3, 4].map((dur) => {
                const isDur = Math.abs(activeSlot.durationBeats - dur) < 0.01;
                return (
                  <button
                    key={dur}
                    type="button"
                    onClick={() =>
                      handleUpdateSlot(safeMeasureIdx, safeSlotIdx, {
                        durationBeats: dur,
                      })
                    }
                    className={`min-h-[30px] rounded-lg px-2 text-xs font-mono font-semibold transition ${
                      isDur
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {dur === 0.5 ? '½' : `${dur}t`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeSlot.durationBeats < 1}
              onClick={() => handleSplitHalf(safeMeasureIdx, safeSlotIdx)}
              className="min-h-[36px] rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 disabled:opacity-40 hover:bg-amber-500/25 transition"
            >
              Dividir ½ + ½
            </button>

            {activeMeasure.slots.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteSlot(safeMeasureIdx, safeSlotIdx)}
                className="min-h-[36px] rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
              >
                Quitar
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}