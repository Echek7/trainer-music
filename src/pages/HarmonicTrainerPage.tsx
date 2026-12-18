import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTapTempo } from '../audio';
import { TransportControls } from '../components';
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
import type { Chart, ChartChordSlot, Chord, NoteName } from '../types/music';
import type { TimeSignature } from '../types/rhythm';
import { ChordGrid } from '../visualization/ChordGrid';
import { GuitarFretboard, PianoKeyboard } from '../visualization';
import type { GuitarPositionOption } from '../visualization';

type InstrumentView = 'guitar' | 'piano';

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

  const width = 200;
  const top = 30;
  const bottom = 20;
  const rowHeight = 32;
  const height = top + fretCount * rowHeight + bottom;
  const left = 38;
  const right = 16;

  const boardW = width - left - right;
  const boardH = fretCount * rowHeight;
  const colGap = boardW / 5;
  const rowGap = rowHeight;

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group flex flex-col items-center rounded-xl border border-slate-700/80 bg-slate-950/85 p-3 text-left hover:border-emerald-400/70 transition"
      title={`Escuchar ${diagram.symbol} · ${diagram.name}`}
    >
      <div className="w-full flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-bold text-slate-100 group-hover:text-emerald-300 transition truncate">
          {diagram.symbol}
        </span>
        <span className="text-[10px] font-mono text-emerald-300 shrink-0">
          Traste {startFret}
        </span>
      </div>
      <span className="w-full text-[11px] text-slate-400 truncate mb-2">
        {diagram.name}
      </span>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="select-none"
        role="img"
        aria-label={`Diagrama de guitarra para ${diagram.symbol} (${diagram.name})`}
      >
        {diagram.mutedStrings.map((sIdx) => (
          <text
            key={`x-${sIdx}`}
            x={left + sIdx * colGap}
            y={top - 10}
            textAnchor="middle"
            className="fill-rose-400 text-[11px] font-bold"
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
              stroke={isNut ? '#e2e8f0' : '#334155'}
              strokeWidth={isNut ? 3.5 : 1.25}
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
              stroke="#475569"
              strokeWidth={1.1 + (5 - sIdx) * 0.14}
            />
          );
        })}

        {Array.from({ length: fretCount }, (_, i) => {
          const fretNum = startFret + i;
          const yMid = top + (i + 0.5) * rowGap;
          return (
            <text
              key={`fl-${fretNum}`}
              x={left - 8}
              y={yMid + 3.5}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono"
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
            ? top - 10
            : top + (clampedFret - startFret + 0.5) * rowGap;

          if (isOpen) {
            return (
              <g key={`open-${n.stringIndex}`}>
                <circle
                  cx={x}
                  cy={y}
                  r={7.5}
                  fill="#020617"
                  stroke={n.isRoot ? '#ef4444' : '#38bdf8'}
                  strokeWidth={1.8}
                />
                <text
                  x={x}
                  y={y + 3}
                  textAnchor="middle"
                  className="fill-slate-100 text-[9px] font-bold"
                >
                  {n.degreeLabel}
                </text>
              </g>
            );
          }

          return (
            <g key={`n-${n.stringIndex}-${n.fret}`}>
              <circle
                cx={x}
                cy={y}
                r={8.5}
                fill={n.isRoot ? '#ef4444' : '#0f172a'}
                stroke={n.isRoot ? '#fca5a5' : '#38bdf8'}
                strokeWidth={1.6}
              />
              <text
                x={x}
                y={y + 3.3}
                textAnchor="middle"
                className="fill-white text-[9.5px] font-bold"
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
      slots: m.slots.map((s) => {
        const chord = createChord(s.chord.root, s.chord.quality);
        return {
          chord,
          durationBeats: s.durationBeats,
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
      slots: m.slots.map((s) => {
        const nextRoot = transposeNote(s.chord.root, delta, preferFlats);
        const chord = createChord(nextRoot, s.chord.quality);
        return {
          chord,
          durationBeats: s.durationBeats,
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
  const makeMeasure = (measureNumber: number, quality: string) => {
    const chord = createChord(root, quality);
    return {
      measureNumber,
      slots: [
        {
          chord,
          durationBeats: 4,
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
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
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
    setEditorOpen(true);
  }, [stop, activeChart, timeSignature, bpm]);

  const handleChangeChart = useCallback(
    (nextChart: Chart) => {
      if (isPlaying) {
        stop();
      }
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

  const selectedSlot: ChartChordSlot | null = useMemo(() => {
    if (!activeChart || !selectedPosition) return null;
    return (
      activeChart.measures[selectedPosition.measureIndex]?.slots[
        selectedPosition.slotIndex
      ] ?? null
    );
  }, [activeChart, selectedPosition]);

  const selectedSlotKey = useMemo(() => {
    if (!activeChart || !selectedPosition) return null;
    const measure = activeChart.measures[selectedPosition.measureIndex];
    const slot = measure?.slots[selectedPosition.slotIndex];
    if (!measure || !slot) return null;
    return `${measure.measureNumber}-${selectedPosition.slotIndex}-${slot.chord.id}`;
  }, [activeChart, selectedPosition]);

  const {
    options: harmonicOptions,
    activeOption,
    visualizerOverlay,
    selectOption,
    resetSelection,
  } = useHarmonicSuggestions(selectedSlot);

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
      void playChordNow(slot.chord);
    },
    [playChordNow],
  );

  const handleBpmChange = useCallback((nextBpm: number) => {
    setBpm(nextBpm);
  }, []);

  const handleTapTempo = useCallback(() => {
    const tapped = tapTempoRef.current.tap();
    if (tapped !== null) {
      setBpm(tapped);
    }
  }, []);

  const handleTimeSignatureChange = useCallback(
    (nextTs: TimeSignature) => {
      stop();
      setTimeSignature(nextTs);
    },
    [stop],
  );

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
    if (!selectedSlot) return [];
    return getVerifiedChordDiagrams(selectedSlot.chord);
  }, [selectedSlot]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="chart-preset-select"
            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Progresión
          </label>
          <select
            id="chart-preset-select"
            value={selectedPreset?.id ?? ''}
            onChange={(e) => handleSelectPreset(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-medium text-slate-100"
          >
            {CHORD_CHARTS.map((chart) => (
              <option key={chart.id} value={chart.id}>
                {chart.title}
              </option>
            ))}
          </select>

          <label
            htmlFor="chart-key-select"
            className="ml-1 text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Tono
          </label>
          <select
            id="chart-key-select"
            value={activeChart?.key ?? 'C'}
            onChange={(e) => handleChangeKey(e.target.value as NoteName)}
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono font-semibold text-emerald-300"
          >
            {ROOT_OPTIONS.map((opt) => (
              <option key={opt.pitchClass} value={opt.defaultNote}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800"
            role="group"
            aria-label="Compás"
          >
            {(['2/4', '3/4', '4/4', '6/8'] as TimeSignature[]).map((ts) => (
              <button
                key={ts}
                type="button"
                onClick={() => handleTimeSignatureChange(ts)}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  timeSignature === ts
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {ts}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCompingEnabled((prev) => !prev)}
            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              compingEnabled
                ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-slate-800/70 text-slate-300'
            }`}
          >
            Comping: {compingEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setChordAudioEnabled((prev) => !prev)}
            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              chordAudioEnabled
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-800/70 text-slate-400'
            }`}
          >
            Acordes: {chordAudioEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setEditorOpen((prev) => !prev)}
            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              editorOpen
                ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                : 'border-slate-700 bg-slate-800/70 text-slate-200 hover:border-slate-600'
            }`}
          >
            {editorOpen ? 'Ocultar grid' : 'Editar grid'}
          </button>
        </div>
      </div>

      {activeChart && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>{activeChart.title}</span>
            <span>
              Tono: {activeChart.key} · {timeSignature} · {bpm} BPM
            </span>
          </div>

          <ChordGrid
            measures={activeChart.measures}
            activeMeasureIndex={activeMeasureIndex}
            activeSlotIndex={activeSlotIndex}
            selectedSlotKey={selectedSlotKey}
            onSelectSlot={handleSelectSlot}
            onPlayChord={handlePlayChord}
          />
        </div>
      )}

      <TransportControls
        isPlaying={isPlaying}
        bpm={bpm}
        metronomeEnabled={metronomeEnabled}
        loopEnabled={loopEnabled}
        timeSignature={timeSignature}
        currentBeatInBar={null}
        canPlay={Boolean(activeChart && activeChart.measures.length > 0)}
        onPlay={() => void togglePlay()}
        onStop={stop}
        onBpmChange={handleBpmChange}
        onTapTempo={handleTapTempo}
        onToggleMetronome={() => setMetronomeEnabled((prev) => !prev)}
        onToggleLoop={() => setLoopEnabled((prev) => !prev)}
      />

      {editorOpen && activeChart && (
        <ChordChartEditor
          chart={activeChart}
          timeSignature={timeSignature}
          selectedMeasureIndex={selectedPosition?.measureIndex ?? 0}
          selectedSlotIndex={selectedPosition?.slotIndex ?? 0}
          onChangeChart={handleChangeChart}
          onCreateNewChart={handleCreateNewChart}
          onSelectPosition={(measureIndex, slotIndex) => {
            setSelectedPosition({ measureIndex, slotIndex });
            resetSelection();
          }}
          onPreviewChord={handlePreviewSlot}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Acorde seleccionado
            </span>
            <h2 className="mt-0.5 text-2xl font-bold text-slate-100">
              {selectedSlot?.chord.symbol ?? '—'}
            </h2>
            {selectedSlot?.chord.tensions &&
              selectedSlot.chord.tensions.length > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  Tensiones: {selectedSlot.chord.tensions.join(', ')}
                </p>
              )}
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Escalas y modos para improvisar
            </span>
            <div className="space-y-2">
              {harmonicOptions.map((option) => {
                const isSelected = activeOption?.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectOption(option.id)}
                    className={`flex w-full flex-col items-start rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-slate-700/80 bg-slate-950/75 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-sm font-semibold">{option.label}</span>
                    {option.notes && (
                      <span className="mt-0.5 text-xs text-slate-400">
                        {option.notes}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800"
              role="tablist"
              aria-label="Instrumento"
            >
              <button
                type="button"
                role="tab"
                aria-selected={instrument === 'guitar'}
                onClick={() => setInstrument('guitar')}
                className={`min-h-[38px] rounded-lg px-4 py-1 text-sm font-semibold transition ${
                  instrument === 'guitar'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Guitarra
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={instrument === 'piano'}
                onClick={() => setInstrument('piano')}
                className={`min-h-[38px] rounded-lg px-4 py-1 text-sm font-semibold transition ${
                  instrument === 'piano'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Piano
              </button>
            </div>

            <span className="text-xs text-slate-400">
              Mostrando:{' '}
              <strong className="text-slate-200">
                {visualizerOverlay?.label ?? selectedSlot?.chord.symbol ?? '—'}
              </strong>{' '}
              · Tónica:{' '}
              <strong className="text-emerald-300">{visualizerRoot}</strong>
            </span>
          </div>

          {instrument === 'guitar' && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-950/70 p-2">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Posición / Caja:
              </span>
              <button
                type="button"
                onClick={() => setGuitarPosition('all')}
                className={`min-h-[30px] rounded-lg px-2.5 text-xs font-semibold transition ${
                  effectiveGuitarPosition === 'all'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                Todo el mástil
              </button>
              {guitarPositionRanges.map((posRange) => {
                const active = effectiveGuitarPosition === posRange.position;
                return (
                  <button
                    key={posRange.position}
                    type="button"
                    onClick={() => setGuitarPosition(posRange.position)}
                    className={`min-h-[30px] rounded-lg px-2.5 text-xs font-mono font-semibold transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    {posRange.label} ({posRange.minFret}–{posRange.maxFret})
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
        </div>
      </div>

      {selectedSlot && chordDiagrams.length > 0 && (
        <section
          aria-label="Diagramas de posiciones del acorde en guitarra"
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                Diagramas en guitarra · {selectedSlot.chord.symbol}
              </h3>
              <p className="text-xs text-slate-400">
                Círculo rojo = raíz (1) · Círculos = grados del acorde · × =
                cuerda apagada. Toca un diagrama para escucharlo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {chordDiagrams.map((diagram) => (
              <GuitarChordDiagramCard
                key={diagram.id}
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
            ))}
          </div>
        </section>
      )}
    </div>
  );
}