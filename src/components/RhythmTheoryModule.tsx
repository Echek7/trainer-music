import { useMemo, useState } from 'react';
import { RHYTHM_LESSON_ITEMS } from '../data/rhythmCells';
import { useRhythmLessonPlayer } from '../hooks/useRhythmLessonPlayer';
import type { LessonStage, TimeSignatureId } from '../types/rhythmLesson';
import { RhythmLessonVisualizer } from './RhythmLessonVisualizer';

const STAGES: { id: LessonStage; label: string; subtitle: string }[] = [
  {
    id: 'subdivision-origin',
    label: '1. Figuras y cómo se dividen',
    subtitle: 'De la redonda a la semicorchea sobre un mismo pulso',
  },
  {
    id: 'names-counting',
    label: '2. Puntillos y duraciones',
    subtitle: 'Cómo se llaman, cuánto duran y cómo contarlos',
  },
  {
    id: 'rests-feel',
    label: '3. Silencios',
    subtitle: 'Cuándo callar sin perder el tiempo',
  },
  {
    id: 'rhythm-cells',
    label: '4. Ritmos, tresillos y 6/8',
    subtitle: 'Combinaciones comunes para tocar y leer',
  },
];

const METERS: { id: TimeSignatureId; help: string }[] = [
  { id: '2/4', help: '2 tiempos por compás · Se siente como marcha: un-dos, un-dos.' },
  { id: '3/4', help: '3 tiempos por compás · Se siente como vals: un-dos-tres.' },
  { id: '4/4', help: '4 tiempos por compás · El compás más común en canciones.' },
  { id: '6/8', help: '6 corcheas en 2 tiempos · Se siente con balanceo de tres en tres.' },
];

export function RhythmTheoryModule() {
  const [stage, setStage] = useState<LessonStage>('subdivision-origin');
  const [timeSignature, setTimeSignature] = useState<TimeSignatureId>('4/4');
  const [bpm, setBpm] = useState<number>(80);
  const [loop, setLoop] = useState<boolean>(true);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string>('origin-whole-note');

  const stageItems = useMemo(() => {
    const filtered = RHYTHM_LESSON_ITEMS.filter(
      (item) => item.stage === stage && item.compatibleMeters.includes(timeSignature),
    );
    return filtered.length > 0
      ? filtered
      : RHYTHM_LESSON_ITEMS.filter((item) => item.stage === stage);
  }, [stage, timeSignature]);

  const activeItem = useMemo(() => {
    return stageItems.find((i) => i.id === selectedId) ?? stageItems[0] ?? null;
  }, [stageItems, selectedId]);

  const { isPlaying, activeStepIndex, togglePlay, stop } = useRhythmLessonPlayer({
    item: activeItem,
    timeSignature,
    bpm,
    loop,
    metronomeEnabled,
  });

  const handleStageChange = (nextStage: LessonStage) => {
    stop();
    setStage(nextStage);
    const firstInStage = RHYTHM_LESSON_ITEMS.find((i) => i.stage === nextStage);
    if (firstInStage) setSelectedId(firstInStage.id);
  };

  const currentMeterHelp =
    METERS.find((m) => m.id === timeSignature)?.help ?? '';

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 text-slate-100 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Clase de ritmo desde cero
          </span>
          <h2 className="text-2xl font-bold text-white">
            Cómo leer, contar y escuchar el ritmo
          </h2>
          <p className="text-sm text-slate-400 mt-1">{currentMeterHelp}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {METERS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                stop();
                setTimeSignature(m.id);
              }}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium border transition ${
                timeSignature === m.id
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              {m.id}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {STAGES.map((s) => {
          const active = s.id === stage;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleStageChange(s.id)}
              className={`text-left rounded-2xl border p-3.5 transition ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-white'
                  : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-semibold">{s.label}</div>
              <div className="text-xs text-slate-400 mt-1">{s.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {stageItems.map((item) => {
          const isSelected = activeItem?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                stop();
                setSelectedId(item.id);
              }}
              className={`rounded-xl px-3 py-2 text-xs sm:text-sm border transition ${
                isSelected
                  ? 'border-amber-400 bg-amber-400/20 text-amber-100 font-medium'
                  : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            className="rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold px-5 py-2.5 text-sm transition"
          >
            {isPlaying ? 'Detener' : 'Escuchar'}
          </button>

          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition ${
              loop
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            Repetir: {loop ? 'Sí' : 'No'}
          </button>

          <button
            type="button"
            onClick={() => setMetronomeEnabled((v) => !v)}
            className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition ${
              metronomeEnabled
                ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            Clic guía: {metronomeEnabled ? 'Sí' : 'No'}
          </button>
        </div>

        <div className="flex items-center gap-3 min-w-[210px]">
          <span className="text-xs font-medium text-slate-300 w-20">{bpm} BPM</span>
          <input
            type="range"
            min={40}
            max={200}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full accent-sky-400"
          />
        </div>
      </div>

      {activeItem && (
        <RhythmLessonVisualizer
          item={activeItem}
          activeStepIndex={activeStepIndex}
          timeSignature={timeSignature}
        />
      )}
    </section>
  );
}