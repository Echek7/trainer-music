import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTapTempo } from '../audio';
import { ChordChartEditor } from '../components/ChordChartEditor';
import {
  CHORD_CHARTS,
  buildHarmonicOptionsForChord,
  createChord,
  transposeNote,
} from '../data/chords';
import {
  getVerifiedChordDiagrams,
  type RenderedChordDiagram,
} from '../data/guitarVoicingsCatalog';
import {
  GUITAR_STANDARD_TUNING_MIDI,
  NOTE_TO_SEMITONE,
  ROOT_OPTIONS,
  getGuitarPositions,
} from '../data/scalesAndModes';
import { useChordChartPlayer } from '../hooks/useChordChartPlayer';
import { useHarmonicSuggestions } from '../hooks/useHarmonicSuggestions';
import type {
  Chart,
  ChartChordSlot,
  ChartMeasure,
  Chord,
  NoteName,
} from '../types/music';
import type { TimeSignature } from '../types/rhythm';
import {
  getMeasureCapacityBeats,
  validateMeasureMetric,
} from '../utils/measureValidation';
import { ChordGrid } from '../visualization/ChordGrid';
import { GuitarFretboard, PianoKeyboard } from '../visualization';
import type { GuitarPositionOption } from '../visualization';

type InstrumentView = 'guitar' | 'piano';
type TrainerMode = 'sheet' | 'study' | 'builder';

export function GuitarChordDiagramCard({
  diagram,
  onPlay,
}: {
  diagram: RenderedChordDiagram;
  onPlay: () => void;
}) {
  const frettedFrets = diagram.notes
    .map((n) => n.fret)
    .filter((f) => f > 0);
  const minNoteFret = frettedFrets.length > 0 ? Math.min(...frettedFrets) : 1;
  const maxNoteFret = frettedFrets.length > 0 ? Math.max(...frettedFrets) : 4;

  const startFret = Math.max(
    1,
    Math.min(diagram.minFret || minNoteFret, minNoteFret),
  );
  const effectiveMaxFret = Math.max(diagram.maxFret || maxNoteFret, maxNoteFret);
  const fretCount = Math.max(4, effectiveMaxFret - startFret + 1);

  const width = 156;
  const top = 22;
  const bottom = 12;
  const rowHeight = 23;
  const height = top + fretCount * rowHeight + bottom;
  const left = 28;
  const right = 10;

  const boardW = width - left - right;
  const boardH = fretCount * rowHeight;
  const colGap = boardW / 5;
  const rowGap = rowHeight;

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group flex flex-col items-center rounded-md border border-slate-800/80 bg-slate-950/50 px-2 py-1.5 text-left hover:border-emerald-400/60 transition"
      title={`Escuchar ${diagram.symbol} · ${diagram.name}`}
    >
      <div className="w-full flex items-baseline justify-between gap-1">
        <span className="text-[10px] text-slate-400 group-hover:text-emerald-300 truncate">
          {diagram.name}
        </span>
        <span className="text-[9px] font-mono text-slate-500 shrink-0">
          {startFret}f
        </span>
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="mt-1 select-none"
        role="img"
        aria-label={`Diagrama de guitarra para ${diagram.symbol} (${diagram.name})`}
      >
        {diagram.mutedStrings.map((sIdx) => (
          <text
            key={`x-${sIdx}`}
            x={left + sIdx * colGap}
            y={top - 7}
            textAnchor="middle"
            className="fill-rose-400/90 text-[9px]"
          >
            ×
          </text>
        ))}

        {Array.from({ length: fretCount + 1 }, (_, i) => {
          const y = top + i * rowGap;
          const isNut = startFret === 1 && i === 0;
          return (
            <line
              key={`h-${i}`}
              x1={left}
              y1={y}
              x2={left + boardW}
              y2={y}
              stroke={isNut ? '#cbd5e1' : '#1e293b'}
              strokeWidth={isNut ? 2.2 : 1}
            />
          );
        })}

        {Array.from({ length: 6 }, (_, sIdx) => {
          const x = left + sIdx * colGap;
          return (
            <line
              key={`v-${sIdx}`}
              x1={x}
              y1={top}
              x2={x}
              y2={top + boardH}
              stroke="#334155"
              strokeWidth={1}
            />
          );
        })}

        {Array.from({ length: fretCount }, (_, i) => {
          const fretNum = startFret + i;
          const yMid = top + (i + 0.5) * rowGap;
          return (
            <text
              key={`fl-${fretNum}`}
              x={left - 5}
              y={yMid + 3}
              textAnchor="end"
              className="fill-slate-500 text-[8.5px] font-mono"
            >
              {fretNum}
            </text>
          );
        })}

        {diagram.notes.map((n) => {
          const x = left + n.stringIndex * colGap;
          const isOpen = n.fret === 0;
          const clampedFret = Math.min(
            startFret + fretCount - 1,
            Math.max(startFret, n.fret),
          );
          const y = isOpen
            ? top - 7
            : top + (clampedFret - startFret + 0.5) * rowGap;

          return (
            <g key={`n-${n.stringIndex}-${n.fret}`}>
              <circle
                cx={x}
                cy={y}
                r={6.6}
                fill={isOpen ? '#020617' : n.isRoot ? '#e11d48' : '#0f172a'}
                stroke={n.isRoot ? '#fda4af' : '#38bdf8'}
                strokeWidth={1.3}
              />
              <text
                x={x}
                y={y + 2.5}
                textAnchor="middle"
                className="fill-slate-100 text-[8px] font-semibold"
              >
                {n.degreeLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </button>
  );
}

function cloneChart(source: Chart, overrideTitle?: string): Chart {
  return {
    id: `${source.id}-custom-${Date.now()}`,
    title: overrideTitle ?? source.title,
    composer: source.composer,
    key: source.key,
    timeSignature: source.timeSignature,
    defaultBpm: source.defaultBpm,
    measures: source.measures.map((m, mIdx) => ({
      measureNumber: mIdx + 1,
      repeatStart: m.repeatStart,
      repeatEnd: m.repeatEnd,
      volta: m.volta,
      sectionLabel: m.sectionLabel,
      isRepeatMeasure: m.isRepeatMeasure,
      slots: m.slots.map((s) => {
        const chord = createChord(s.chord.root, s.chord.quality);
        return {
          chord,
          durationBeats: s.durationBeats,
          kind: s.kind,
          isRest: s.isRest,
          harmonicOptions: buildHarmonicOptionsForChord(chord),
        };
      }),
    })),
  };
}

function transposeChartToKey(source: Chart, nextKey: NoteName): Chart {
  const fromPc = NOTE_TO_SEMITONE[source.key] ?? 0;
  const toPc = NOTE_TO_SEMITONE[nextKey] ?? 0;
  const delta = (((toPc - fromPc) % 12) + 12) % 12;
  const preferFlats = nextKey.includes('b') || nextKey === 'F';

  return {
    ...source,
    key: nextKey,
    title: `${source.title.replace(/\s*\([^)]*\)$/, '')} (${nextKey})`,
    measures: source.measures.map((m, mIdx) => ({
      measureNumber: mIdx + 1,
      repeatStart: m.repeatStart,
      repeatEnd: m.repeatEnd,
      volta: m.volta,
      sectionLabel: m.sectionLabel,
      isRepeatMeasure: m.isRepeatMeasure,
      slots: m.slots.map((s) => {
        const nextRoot = transposeNote(s.chord.root, delta, preferFlats);
        const chord = createChord(nextRoot, s.chord.quality);
        return {
          chord,
          durationBeats: s.durationBeats,
          kind: s.kind,
          isRest: s.isRest,
          harmonicOptions: buildHarmonicOptionsForChord(chord),
        };
      }),
    })),
  };
}

function createBlankChart(
  timeSignature: TimeSignature,
  defaultBpm: number,
  root: NoteName = 'C',
): Chart {
  const capacity = getMeasureCapacityBeats(timeSignature);
  const makeMeasure = (measureNumber: number, quality: string): ChartMeasure => {
    const chord = createChord(root, quality);
    return {
      measureNumber,
      slots: [
        {
          chord,
          durationBeats: capacity,
          kind: 'chord',
          isRest: false,
          harmonicOptions: buildHarmonicOptionsForChord(chord),
        },
      ],
    };
  };

  return {
    id: `custom-chart-${Date.now()}`,
    title: `Progresión en ${root}`,
    composer: 'Usuario',
    key: root,
    timeSignature,
    defaultBpm,
    measures: [
      makeMeasure(1, 'min7'),
      makeMeasure(2, 'dom7'),
      makeMeasure(3, 'maj7'),
      makeMeasure(4, 'maj7'),
    ],
  };
}

function isRestSlot(slot: ChartChordSlot | null): boolean {
  return Boolean(slot && (slot.kind === 'rest' || slot.isRest));
}

export function HarmonicTrainerPage() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    CHORD_CHARTS[0]?.id ?? '',
  );

  const selectedPreset = useMemo(
    () =>
      CHORD_CHARTS.find((c) => c.id === selectedPresetId) ??
      CHORD_CHARTS[0] ??
      null,
    [selectedPresetId],
  );

  const [editableChart, setEditableChart] = useState<Chart | null>(() =>
    selectedPreset ? cloneChart(selectedPreset, selectedPreset.title) : null,
  );
  const [mode, setMode] = useState<TrainerMode>('sheet');
  const [compingEnabled, setCompingEnabled] = useState<boolean>(false);

  const activeChart = editableChart;

  const [timeSignature, setTimeSignature] = useState<TimeSignature>(
    selectedPreset?.timeSignature ?? '4/4',
  );
  const [bpm, setBpm] = useState<number>(selectedPreset?.defaultBpm ?? 96);
  const [metronomeEnabled, setMetronomeEnabled] = useState(true);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [chordAudioEnabled, setChordAudioEnabled] = useState(true);
  const [instrument, setInstrument] = useState<InstrumentView>('guitar');
  const [guitarPosition, setGuitarPosition] =
    useState<GuitarPositionOption>('all');

  const [selectedPosition, setSelectedPosition] = useState<{
    measureIndex: number;
    slotIndex: number;
  } | null>(
    selectedPreset && selectedPreset.measures[0]?.slots[0]
      ? { measureIndex: 0, slotIndex: 0 }
      : null,
  );

  const tapTempoRef = useRef(createTapTempo());

  const {
    isPlaying,
    activeMeasureIndex,
    activeSlotIndex,
    playChordNow,
    stop,
    togglePlay,
  } = useChordChartPlayer({
    chart: activeChart,
    bpm,
    timeSignature,
    metronomeEnabled,
    loopEnabled,
    chordAudioEnabled,
    compingEnabled,
  });

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      stop();
      setSelectedPresetId(presetId);
      const found = CHORD_CHARTS.find((c) => c.id === presetId) ?? null;
      if (!found) return;
      setEditableChart(cloneChart(found, found.title));
      setTimeSignature(found.timeSignature);
      setBpm(found.defaultBpm);
      setGuitarPosition('all');
      setSelectedPosition(
        found.measures[0]?.slots[0] ? { measureIndex: 0, slotIndex: 0 } : null,
      );
    },
    [stop],
  );

  const handleChangeKey = useCallback(
    (nextKey: NoteName) => {
      if (!activeChart) return;
      if (isPlaying) stop();
      setEditableChart(transposeChartToKey(activeChart, nextKey));
    },
    [activeChart, isPlaying, stop],
  );

  const handleCreateNewChart = useCallback(() => {
    stop();
    const keyRoot: NoteName = activeChart?.key || 'C';
    const nextChart = createBlankChart(timeSignature, bpm, keyRoot);
    setEditableChart(nextChart);
    setSelectedPosition({ measureIndex: 0, slotIndex: 0 });
    setMode('builder');
  }, [stop, activeChart, timeSignature, bpm]);

  const handleChangeChart = useCallback(
    (nextChart: Chart) => {
      if (isPlaying) stop();
      setEditableChart(nextChart);
    },
    [isPlaying, stop],
  );

  useEffect(() => {
    if (
      activeMeasureIndex !== null &&
      activeSlotIndex !== null &&
      activeChart?.measures[activeMeasureIndex]?.slots[activeSlotIndex]
    ) {
      setSelectedPosition({
        measureIndex: activeMeasureIndex,
        slotIndex: activeSlotIndex,
      });
    }
  }, [activeChart, activeMeasureIndex, activeSlotIndex]);

  const selectedMeasureIndex = selectedPosition?.measureIndex ?? 0;
  const selectedSlotIndex = selectedPosition?.slotIndex ?? 0;

  const selectedMeasure: ChartMeasure | null = useMemo(() => {
    if (!activeChart) return null;
    return activeChart.measures[selectedMeasureIndex] ?? null;
  }, [activeChart, selectedMeasureIndex]);

  const selectedSlot: ChartChordSlot | null = useMemo(() => {
    if (!selectedMeasure) return null;
    return selectedMeasure.slots[selectedSlotIndex] ?? null;
  }, [selectedMeasure, selectedSlotIndex]);

  const selectedSlotKey = useMemo(() => {
    if (!activeChart || !selectedPosition || !selectedMeasure || !selectedSlot) {
      return null;
    }
    return `${selectedMeasure.measureNumber}-${selectedPosition.slotIndex}-${selectedSlot.chord.id}`;
  }, [activeChart, selectedPosition, selectedMeasure, selectedSlot]);

  const {
    options: harmonicOptions,
    activeOption,
    visualizerOverlay,
    selectOption,
    resetSelection,
  } = useHarmonicSuggestions(isRestSlot(selectedSlot) ? null : selectedSlot);

  const handleSelectSlot = useCallback(
    (measureIndex: number, slotIndex: number, _slot: ChartChordSlot) => {
      setSelectedPosition({ measureIndex, slotIndex });
      resetSelection();
    },
    [resetSelection],
  );

  const handlePlayChord = useCallback(
    (chord: Chord) => {
      void playChordNow(chord);
    },
    [playChordNow],
  );

  const handlePreviewSlot = useCallback(
    (slot: ChartChordSlot) => {
      if (isRestSlot(slot)) return;
      void playChordNow(slot.chord);
    },
    [playChordNow],
  );

  const handleTapTempo = useCallback(() => {
    const tapped = tapTempoRef.current.tap();
    if (tapped !== null) setBpm(tapped);
  }, []);

  const handleTimeSignatureChange = useCallback(
    (nextTs: TimeSignature) => {
      stop();
      setTimeSignature(nextTs);
    },
    [stop],
  );

  const updateSelectedMeasure = useCallback(
    (updater: (measure: ChartMeasure) => ChartMeasure) => {
      if (!activeChart || !selectedMeasure) return;
      const nextMeasures = activeChart.measures.map((m, idx) =>
        idx === selectedMeasureIndex ? updater(m) : m,
      );
      handleChangeChart({ ...activeChart, measures: nextMeasures });
    },
    [activeChart, selectedMeasure, selectedMeasureIndex, handleChangeChart],
  );

  const handleToggleRestSlot = useCallback(() => {
    updateSelectedMeasure((m) => ({
      ...m,
      slots: m.slots.map((slot, idx) => {
        if (idx !== selectedSlotIndex) return slot;
        const nextRest = !isRestSlot(slot);
        return {
          ...slot,
          kind: nextRest ? 'rest' : 'chord',
          isRest: nextRest,
        };
      }),
    }));
  }, [updateSelectedMeasure, selectedSlotIndex]);

  const handleAutoAdjustMeasureDuration = useCallback(() => {
    if (!selectedMeasure) return;
    const capacity = getMeasureCapacityBeats(timeSignature);
    updateSelectedMeasure((m) => {
      if (m.slots.length === 0) {
        const chord = createChord(activeChart?.key ?? 'C', 'maj7');
        return {
          ...m,
          slots: [
            {
              chord,
              durationBeats: capacity,
              kind: 'chord',
              isRest: false,
              harmonicOptions: buildHarmonicOptionsForChord(chord),
            },
          ],
        };
      }
      const total = m.slots.reduce((acc, s) => acc + s.durationBeats, 0);
      if (total <= 0) {
        const even = capacity / m.slots.length;
        return {
          ...m,
          slots: m.slots.map((s) => ({ ...s, durationBeats: even })),
        };
      }
      const factor = capacity / total;
      return {
        ...m,
        slots: m.slots.map((s) => ({
          ...s,
          durationBeats: Math.max(0.5, Number((s.durationBeats * factor).toFixed(2))),
        })),
      };
    });
  }, [selectedMeasure, timeSignature, updateSelectedMeasure, activeChart?.key]);

  const sectionMeasures = useMemo(() => {
    if (!activeChart) return [];
    return activeChart.measures
      .map((m, idx) => ({ measure: m, index: idx }))
      .filter(({ measure }) => Boolean(measure.sectionLabel));
  }, [activeChart]);

  const measureValidation = useMemo(() => {
    if (!selectedMeasure) return null;
    return validateMeasureMetric(selectedMeasure, timeSignature);
  }, [selectedMeasure, timeSignature]);

  const visualizerRoot: NoteName =
    visualizerOverlay?.root ?? selectedSlot?.chord.root ?? 'C';

  const visualizerIntervals: number[] =
    visualizerOverlay?.intervals ?? selectedSlot?.chord.intervals ?? [0, 4, 7];

  const guitarPositionRanges = useMemo(
    () => getGuitarPositions(visualizerRoot, visualizerIntervals),
    [visualizerRoot, visualizerIntervals],
  );

  const effectiveGuitarPosition: GuitarPositionOption = useMemo(() => {
    if (guitarPosition === 'all') return 'all';
    return guitarPosition <= guitarPositionRanges.length ? guitarPosition : 'all';
  }, [guitarPosition, guitarPositionRanges.length]);

  const chordDiagrams = useMemo(() => {
    if (!selectedSlot || isRestSlot(selectedSlot)) return [];
    return getVerifiedChordDiagrams(selectedSlot.chord);
  }, [selectedSlot]);

  return (
    <div className="space-y-5">
      {/* Barra superior: selector de 3 vistas, chart, tono, compás y transporte */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <nav
            className="inline-flex h-8 items-center rounded-md border border-slate-800 bg-slate-950/70 p-0.5"
            aria-label="Modos del entrenador armónico"
          >
            {(
              [
                ['sheet', 'Hoja'],
                ['study', 'Estudio'],
                ['builder', 'Constructor'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`h-full rounded px-2.5 text-xs font-medium transition ${
                  mode === key
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <select
            id="chart-preset-select"
            aria-label="Progresión"
            value={selectedPreset?.id ?? ''}
            onChange={(e) => handleSelectPreset(e.target.value)}
            className="h-8 rounded-md border border-slate-800 bg-slate-950/70 px-2 text-xs text-slate-100 focus:border-emerald-400/60 focus:outline-none"
          >
            {CHORD_CHARTS.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.title}
              </option>
            ))}
          </select>

          <select
            id="chart-key-select"
            aria-label="Tono"
            value={activeChart?.key ?? 'C'}
            onChange={(e) => handleChangeKey(e.target.value as NoteName)}
            className="h-8 rounded-md border border-slate-800 bg-slate-950/70 px-2 text-xs font-mono text-emerald-300 focus:border-emerald-400/60 focus:outline-none"
          >
            {ROOT_OPTIONS.map((opt) => (
              <option key={opt.pitchClass} value={opt.defaultNote}>
                {opt.label}
              </option>
            ))}
          </select>

          <div
            className="inline-flex h-8 items-center rounded-md border border-slate-800 bg-slate-950/70 p-0.5"
            role="group"
            aria-label="Compás"
          >
            {(['2/4', '3/4', '4/4', '6/8'] as TimeSignature[]).map((ts) => (
              <button
                key={ts}
                type="button"
                onClick={() => handleTimeSignatureChange(ts)}
                className={`h-full rounded px-1.5 text-[11px] font-mono transition ${
                  timeSignature === ts
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {ts}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void togglePlay()}
            disabled={!activeChart || activeChart.measures.length === 0}
            className={`h-8 rounded-md px-3 text-xs font-medium transition disabled:opacity-40 ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isPlaying ? 'Pausa' : 'Play'}
          </button>

          {isPlaying && (
            <button
              type="button"
              onClick={stop}
              className="h-8 rounded-md border border-slate-800 px-2 text-xs text-slate-300 hover:text-white"
            >
              Stop
            </button>
          )}

          <label className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-800 bg-slate-950/70 px-2 text-[11px] font-mono text-slate-300">
            <input
              type="number"
              min={40}
              max={260}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value) || 96)}
              className="w-11 bg-transparent text-right text-emerald-300 focus:outline-none"
              aria-label="BPM"
            />
            <span className="text-slate-500">bpm</span>
          </label>

          <button
            type="button"
            onClick={handleTapTempo}
            className="h-8 rounded-md border border-slate-800 px-2 text-[11px] text-slate-400 hover:text-slate-200"
          >
            Tap
          </button>

          <button
            type="button"
            onClick={() => setMetronomeEnabled((prev) => !prev)}
            className={`h-8 rounded-md border px-2 text-[11px] transition ${
              metronomeEnabled
                ? 'border-slate-700 text-slate-200'
                : 'border-slate-900 text-slate-500'
            }`}
          >
            Click
          </button>

          <button
            type="button"
            onClick={() => setLoopEnabled((prev) => !prev)}
            className={`h-8 rounded-md border px-2 text-[11px] transition ${
              loopEnabled
                ? 'border-slate-700 text-slate-200'
                : 'border-slate-900 text-slate-500'
            }`}
          >
            Loop
          </button>

          <button
            type="button"
            onClick={() => setCompingEnabled((prev) => !prev)}
            className={`h-8 rounded-md border px-2 text-[11px] transition ${
              compingEnabled
                ? 'border-amber-400/50 bg-amber-500/10 text-amber-200'
                : 'border-slate-900 text-slate-500'
            }`}
          >
            Comp
          </button>

          <button
            type="button"
            onClick={() => setChordAudioEnabled((prev) => !prev)}
            className={`h-8 rounded-md border px-2 text-[11px] transition ${
              chordAudioEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-900 text-slate-500'
            }`}
          >
            Audio
          </button>
        </div>
      </header>

      {/* Vista 1: Hoja / Práctica (sin mástil gigante ni editor encima) */}
      {mode === 'sheet' && activeChart && (
        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-200">
              {activeChart.title}
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono">
                {activeChart.key} · {timeSignature} · {bpm} BPM
              </span>
              <button
                type="button"
                onClick={() => setMode('study')}
                className="text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
              >
                Abrir Estudio
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-950/40 p-2.5">
            <ChordGrid
              measures={activeChart.measures}
              activeMeasureIndex={activeMeasureIndex}
              activeSlotIndex={activeSlotIndex}
              selectedSlotKey={selectedSlotKey}
              onSelectSlot={handleSelectSlot}
              onPlayChord={handlePlayChord}
            />
          </div>
        </section>
      )}

      {/* Vista 2: Estudio (análisis por secciones, opciones armónicas y visores) */}
      {mode === 'study' && activeChart && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 mr-1">
                Secciones
              </span>
              {sectionMeasures.length > 0 ? (
                sectionMeasures.map(({ measure, index }) => (
                  <button
                    key={`sec-${measure.measureNumber}`}
                    type="button"
                    onClick={() => {
                      setSelectedPosition({ measureIndex: index, slotIndex: 0 });
                      resetSelection();
                    }}
                    className={`rounded px-2 py-0.5 text-xs font-mono transition ${
                      selectedMeasureIndex === index
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {measure.sectionLabel} (c.{measure.measureNumber})
                  </button>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  Compás {selectedMeasureIndex + 1} de {activeChart.measures.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMode('sheet')}
              className="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-400/60"
            >
              Volver a Hoja
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">
                    Compás {selectedMeasureIndex + 1} · Acorde
                  </p>
                  <h2 className="text-2xl font-semibold text-slate-100">
                    {isRestSlot(selectedSlot)
                      ? 'N.C.'
                      : selectedSlot?.chord.symbol ?? '—'}
                  </h2>
                </div>
                {selectedSlot && !isRestSlot(selectedSlot) && (
                  <button
                    type="button"
                    onClick={() => handlePlayChord(selectedSlot.chord)}
                    className="text-xs text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
                  >
                    Escuchar
                  </button>
                )}
              </div>

              {!isRestSlot(selectedSlot) &&
                selectedSlot?.chord.tensions &&
                selectedSlot.chord.tensions.length > 0 && (
                  <p className="text-[11px] font-mono text-slate-400">
                    {selectedSlot.chord.tensions.join(' · ')}
                  </p>
                )}

              <div className="space-y-1">
                {harmonicOptions.map((option) => {
                  const isSelected = activeOption?.id === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => selectOption(option.id)}
                      className={`flex w-full flex-col items-start rounded-md px-2.5 py-1.5 text-left transition ${
                        isSelected
                          ? 'bg-slate-800/90 text-white ring-1 ring-sky-400/50'
                          : 'text-slate-300 hover:bg-slate-900/70'
                      }`}
                    >
                      <span className="text-xs font-medium">{option.label}</span>
                      {option.notes && (
                        <span className="text-[10px] text-slate-500">
                          {option.notes}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="inline-flex rounded-md border border-slate-800 bg-slate-950/70 p-0.5"
                  role="tablist"
                  aria-label="Instrumento"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={instrument === 'guitar'}
                    onClick={() => setInstrument('guitar')}
                    className={`rounded px-2.5 py-1 text-xs transition ${
                      instrument === 'guitar'
                        ? 'bg-slate-800 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Guitarra
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={instrument === 'piano'}
                    onClick={() => setInstrument('piano')}
                    className={`rounded px-2.5 py-1 text-xs transition ${
                      instrument === 'piano'
                        ? 'bg-slate-800 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Piano
                  </button>
                </div>

                <span className="text-xs text-slate-400">
                  {visualizerOverlay?.label ?? selectedSlot?.chord.symbol ?? '—'} ·{' '}
                  <span className="font-mono text-emerald-300">
                    {visualizerRoot}
                  </span>
                </span>
              </div>

              {instrument === 'guitar' && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setGuitarPosition('all')}
                    className={`rounded px-2 py-0.5 text-[11px] transition ${
                      effectiveGuitarPosition === 'all'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Mástil completo
                  </button>
                  {guitarPositionRanges.map((posRange) => {
                    const active = effectiveGuitarPosition === posRange.position;
                    return (
                      <button
                        key={posRange.position}
                        type="button"
                        onClick={() => setGuitarPosition(posRange.position)}
                        className={`rounded px-2 py-0.5 text-[11px] font-mono transition ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {posRange.label} {posRange.minFret}–{posRange.maxFret}
                      </button>
                    );
                  })}
                </div>
              )}

              {instrument === 'guitar' ? (
                <GuitarFretboard
                  root={visualizerRoot}
                  intervals={visualizerIntervals}
                  position={effectiveGuitarPosition}
                  activeMidi={null}
                />
              ) : (
                <PianoKeyboard
                  root={visualizerRoot}
                  intervals={visualizerIntervals}
                  activeMidi={null}
                />
              )}

              {selectedSlot && !isRestSlot(selectedSlot) && chordDiagrams.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {chordDiagrams.map((diagram) => (
                    <div key={diagram.id} className="shrink-0">
                      <GuitarChordDiagramCard
                        diagram={diagram}
                        onPlay={() =>
                          void playChordNow(
                            selectedSlot.chord,
                            0.85,
                            diagram.notes.map((n) => {
                              const rootPc = NOTE_TO_SEMITONE[diagram.root] ?? 0;
                              const strOpenPc =
                                (GUITAR_STANDARD_TUNING_MIDI[n.stringIndex] ?? 40) %
                                12;
                              const notePc = (strOpenPc + n.fret) % 12;
                              return (notePc - rootPc + 12) % 12;
                            }),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Vista 3: Constructor (notación, validación métrica y edición directa) */}
      {mode === 'builder' && activeChart && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-mono text-slate-400 mr-1">
                Compás {selectedMeasureIndex + 1}
              </span>

              <button
                type="button"
                onClick={handleToggleRestSlot}
                className={`rounded border px-2 py-1 text-[11px] transition ${
                  isRestSlot(selectedSlot)
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                N.C.
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSelectedMeasure((m) => ({
                    ...m,
                    repeatStart: !m.repeatStart,
                  }))
                }
                className={`rounded border px-2 py-1 text-[11px] font-mono transition ${
                  selectedMeasure?.repeatStart
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                |:
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSelectedMeasure((m) => ({
                    ...m,
                    repeatEnd: !m.repeatEnd,
                  }))
                }
                className={`rounded border px-2 py-1 text-[11px] font-mono transition ${
                  selectedMeasure?.repeatEnd
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                :|
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSelectedMeasure((m) => ({
                    ...m,
                    volta: m.volta === 1 ? 2 : m.volta === 2 ? undefined : 1,
                  }))
                }
                className={`rounded border px-2 py-1 text-[11px] font-mono transition ${
                  selectedMeasure?.volta
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {selectedMeasure?.volta ? `${selectedMeasure.volta}.` : 'Casilla'}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSelectedMeasure((m) => ({
                    ...m,
                    isRepeatMeasure: !m.isRepeatMeasure,
                  }))
                }
                className={`rounded border px-2 py-1 text-[11px] font-mono transition ${
                  selectedMeasure?.isRepeatMeasure
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                %
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSelectedMeasure((m) => ({
                    ...m,
                    sectionLabel: m.sectionLabel
                      ? undefined
                      : String.fromCharCode(65 + (selectedMeasureIndex % 4)),
                  }))
                }
                className={`rounded border px-2 py-1 text-[11px] transition ${
                  selectedMeasure?.sectionLabel
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {selectedMeasure?.sectionLabel
                  ? `Sec ${selectedMeasure.sectionLabel}`
                  : 'Sección'}
              </button>
            </div>

            {measureValidation && (
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span
                  className={
                    measureValidation.status === 'ok'
                      ? 'text-emerald-300'
                      : measureValidation.status === 'underflow'
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }
                >
                  {measureValidation.status} ({measureValidation.actualBeats}/
                  {measureValidation.expectedBeats})
                </span>
                {measureValidation.status !== 'ok' && (
                  <button
                    type="button"
                    onClick={handleAutoAdjustMeasureDuration}
                    className="rounded border border-slate-700 px-2 py-0.5 text-slate-200 hover:border-emerald-400/60"
                  >
                    Auto-ajustar
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-950/40 p-2.5">
            <ChordGrid
              measures={activeChart.measures}
              activeMeasureIndex={activeMeasureIndex}
              activeSlotIndex={activeSlotIndex}
              selectedSlotKey={selectedSlotKey}
              onSelectSlot={handleSelectSlot}
              onPlayChord={handlePlayChord}
            />
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <ChordChartEditor
              chart={activeChart}
              timeSignature={timeSignature}
              selectedMeasureIndex={selectedMeasureIndex}
              selectedSlotIndex={selectedSlotIndex}
              onChangeChart={handleChangeChart}
              onCreateNewChart={handleCreateNewChart}
              onSelectPosition={(measureIndex, slotIndex) => {
                setSelectedPosition({ measureIndex, slotIndex });
                resetSelection();
              }}
              onPreviewChord={handlePreviewSlot}
            />
          </div>
        </section>
      )}
    </div>
  );
}