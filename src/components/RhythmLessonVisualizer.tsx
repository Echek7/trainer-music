import { useMemo } from 'react';
import type { RhythmEvent, RhythmFigure, TimeSignature } from '../types';
import type { RhythmLessonItem, StepKind, TimeSignatureId } from '../types/rhythmLesson';
import { RhythmNotation } from '../visualization';

interface RhythmLessonVisualizerProps {
  item: RhythmLessonItem;
  activeStepIndex: number | null;
  timeSignature?: TimeSignatureId;
}

interface ConvertedLessonItem {
  events: RhythmEvent[];
  stepToEventMap: number[];
}

function getFigureForDuration(
  durationBeats: number,
  isRest: boolean,
): RhythmFigure {
  const rounded = Math.round(durationBeats * 1000) / 1000;

  if (isRest) {
    if (rounded >= 3.9) return 'whole_rest';
    if (rounded >= 1.9) return 'half_rest';
    if (rounded >= 0.9) return 'quarter_rest';
    if (rounded >= 0.3) return 'eighth_rest';
    return 'sixteenth_rest';
  }

  if (rounded >= 3.9) return 'whole';
  if (rounded >= 2.9) return 'dotted_half';
  if (rounded >= 1.9) return 'half';
  if (rounded >= 1.4) return 'dotted_quarter';
  if (rounded >= 0.9) return 'quarter';
  if (rounded >= 0.7) return 'dotted_eighth';
  if (rounded >= 0.6) return 'quarter'; // Tresillo de negra
  if (rounded >= 0.3) return 'eighth';  // Corchea
  return 'sixteenth';
}

export function convertLessonItemToEvents(item: RhythmLessonItem): ConvertedLessonItem {
  const steps = item.steps;
  const events: RhythmEvent[] = [];
  const stepToEventMap: number[] = new Array(steps.length).fill(0);

  if (!steps || steps.length === 0) {
    return { events: [], stepToEventMap: [] };
  }

  const subPerBeat = item.subdivisionPerBeat;
  let i = 0;

  while (i < steps.length) {
    const kind = steps[i];
    const startIndex = i;

    if (kind === 'hit') {
      let count = 1;
      i++;
      while (i < steps.length && steps[i] === 'tie') {
        count++;
        i++;
      }
      const durationBeats = (count / subPerBeat) * (item.beats / (steps.length / subPerBeat));
      const figure = getFigureForDuration(durationBeats, false);
      const eventIndex = events.length;
      events.push({
        figure,
        durationBeats,
        isRest: false,
      });
      for (let s = startIndex; s < i; s++) {
        stepToEventMap[s] = eventIndex;
      }
    } else if (kind === 'rest') {
      let count = 1;
      i++;
      while (i < steps.length && steps[i] === 'rest') {
        count++;
        i++;
      }
      const durationBeats = (count / subPerBeat) * (item.beats / (steps.length / subPerBeat));
      const figure = getFigureForDuration(durationBeats, true);
      const eventIndex = events.length;
      events.push({
        figure,
        durationBeats,
        isRest: true,
      });
      for (let s = startIndex; s < i; s++) {
        stepToEventMap[s] = eventIndex;
      }
    } else {
      i++;
    }
  }

  return { events, stepToEventMap };
}

function getFriendlyStep(kind: StepKind) {
  switch (kind) {
    case 'hit':
      return {
        mark: '●',
        text: 'Toca',
        classes: 'border-sky-400/70 bg-sky-500/20 text-sky-200',
      };
    case 'tie':
      return {
        mark: '—',
        text: 'Mantén',
        classes: 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200',
      };
    case 'rest':
      return {
        mark: '·',
        text: 'Calla',
        classes: 'border-slate-700 bg-slate-900/80 text-slate-500',
      };
  }
}

function formatDurationText(beats: number): string {
  if (beats === 1) return 'Dura 1 tiempo (1 pulso completo)';
  if (beats === 0.5) return 'Dura medio tiempo (0.5 pulsos)';
  if (beats === 1.5) return 'Dura 1 tiempo y medio (1.5 pulsos)';
  return `Dura ${beats} tiempos (${beats} pulsos completos)`;
}

export function RhythmLessonVisualizer({
  item,
  activeStepIndex,
  timeSignature = '4/4',
}: RhythmLessonVisualizerProps) {
  const { events, stepToEventMap } = useMemo(
    () => convertLessonItemToEvents(item),
    [item],
  );

  const activeEventIndex =
    activeStepIndex !== null && stepToEventMap[activeStepIndex] !== undefined
      ? stepToEventMap[activeStepIndex]
      : null;

  const groupSize = item.subdivisionPerBeat;
  const groups: { beatNumber: number; startIdx: number; steps: StepKind[] }[] = [];

  for (let i = 0; i < item.steps.length; i += groupSize) {
    groups.push({
      beatNumber: Math.floor(i / groupSize) + 1,
      startIdx: i,
      steps: item.steps.slice(i, i + groupSize),
    });
  }

  const selectedMeter = (timeSignature || item.compatibleMeters[0] || '4/4') as TimeSignature;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5 space-y-5">
      {/* Partitura real con RhythmNotation */}
      <RhythmNotation
        events={events}
        timeSignature={selectedMeter}
        activeEventIndex={activeEventIndex}
        title={item.title}
      />

      {/* Explicación amigable en español */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3 text-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div>
            <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">
              Lección teórica
            </span>
            <h3 className="text-lg font-bold text-white">{item.title}</h3>
          </div>
          <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
            {formatDurationText(item.beats)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              ¿Cómo se cuenta con la voz?
            </span>
            <p className="text-base font-bold text-amber-300">{item.countingCue}</p>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              ¿Cómo suena al tocarlo?
            </span>
            <p className="text-slate-300 text-xs sm:text-sm">{item.audioTip}</p>
          </div>
        </div>

        {item.restCue && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs sm:text-sm text-amber-200/90">
            <strong className="font-semibold text-amber-300 block mb-0.5">
              💡 Consejo para no perder la marcha:
            </strong>
            {item.restCue}
          </div>
        )}
      </div>

      {/* Desglose paso a paso de los tiempos */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-slate-300">
            Desglose pulso por pulso (metrónomo)
          </span>
          <span>
            {groupSize === 3 ? 'División en 3 (tresillo / 6-8)' : 'División en 4 (semicorcheas)'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {groups.map((group) => (
            <div
              key={group.startIdx}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-slate-200">Tiempo {group.beatNumber}</span>
                <span className="text-[11px] opacity-75">
                  {group.steps.length === 3 ? '3 partes' : '4 partes'}
                </span>
              </div>

              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${group.steps.length}, minmax(0, 1fr))` }}
              >
                {group.steps.map((kind, offset) => {
                  const stepIdx = group.startIdx + offset;
                  const isActive = activeStepIndex === stepIdx;
                  const badge = getFriendlyStep(kind);

                  return (
                    <div
                      key={stepIdx}
                      className={`flex flex-col items-center justify-center rounded-lg border py-2.5 transition-all ${
                        badge.classes
                      } ${
                        isActive
                          ? 'ring-2 ring-amber-300 bg-amber-400/25 text-white scale-[1.03]'
                          : ''
                      }`}
                    >
                      <span className="text-base leading-none font-bold">{badge.mark}</span>
                      <span className="mt-1 text-[10px] opacity-85">{badge.text}</span>
                    </div>
                  );
                })}
              </div>

              <div className="h-1 w-full rounded-full bg-slate-700/80" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}