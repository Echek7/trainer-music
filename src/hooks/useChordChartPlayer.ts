import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Chart, ChartChordSlot, Chord } from '../types/music';
import type { TimeSignature } from '../types/rhythm';
import { NOTE_TO_SEMITONE } from '../data/scalesAndModes';
import {
  LookaheadScheduler,
  TIME_SIGNATURE_SPECS,
  ensureAudioContext,
  playSynthTone,
} from '../audio';

export interface ActiveChartPosition {
  measureIndex: number | null;
  slotIndex: number | null;
}

interface ScheduledSlotHit {
  measureIndex: number;
  slotIndex: number;
  slot: ChartChordSlot;
  isRest: boolean;
  startQuarterInChart: number;
  durationQuarters: number;
}

function semitoneToHz(midiNote: number): number {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

function isRestSlot(slot: ChartChordSlot): boolean {
  return Boolean(slot.isRest || slot.kind === 'rest');
}

/**
 * Builds clean chord frequencies:
 * - Roots in C..F start in octave 3 so low intervals don't mud together;
 *   higher roots (F#..B) start in octave 2/3 cleanly.
 * - Filters duplicate pitch classes so stacked intervals (9, 11, 13) stay clear.
 */
export function getChordFrequenciesHz(
  chord: Chord,
  intervalsOverride?: number[],
): number[] {
  const rootSemitone = NOTE_TO_SEMITONE[chord.root] ?? 0;
  const baseOctave = rootSemitone <= 5 ? 3 : 2;
  const rootMidi = (baseOctave + 1) * 12 + rootSemitone;
  const sourceIntervals =
    intervalsOverride && intervalsOverride.length > 0
      ? intervalsOverride
      : chord.intervals;

  const seenMidi = new Set<number>();
  const midis: number[] = [];

  for (const offset of sourceIntervals) {
    let midi = rootMidi + offset;
    while (midi < 48) midi += 12;
    while (midi > 84) midi -= 12;
    if (!seenMidi.has(midi)) {
      seenMidi.add(midi);
      midis.push(midi);
    }
  }

  return midis.sort((a, b) => a - b).map(semitoneToHz);
}

interface UseChordChartPlayerOptions {
  chart: Chart | null;
  bpm: number;
  timeSignature: TimeSignature;
  metronomeEnabled: boolean;
  loopEnabled: boolean;
  chordAudioEnabled: boolean;
  compingEnabled?: boolean;
}

export function useChordChartPlayer({
  chart,
  bpm,
  timeSignature,
  metronomeEnabled,
  loopEnabled,
  chordAudioEnabled,
  compingEnabled = false,
}: UseChordChartPlayerOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePosition, setActivePosition] = useState<ActiveChartPosition>({
    measureIndex: null,
    slotIndex: null,
  });

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const highlightTimersRef = useRef<number[]>([]);
  const totalQuartersElapsedRef = useRef<number>(0);
  const triggeredSlotKeysRef = useRef<Set<string>>(new Set());

  const clearTimers = useCallback(() => {
    highlightTimersRef.current.forEach((id) => window.clearTimeout(id));
    highlightTimersRef.current = [];
  }, []);

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    clearTimers();
    totalQuartersElapsedRef.current = 0;
    triggeredSlotKeysRef.current.clear();
    setIsPlaying(false);
    setActivePosition({ measureIndex: null, slotIndex: null });
  }, [clearTimers]);

  const playChordNow = useCallback(
    async (
      chord: Chord,
      durationSec = 0.85,
      intervalsOverride?: number[],
    ) => {
      const ctx = await ensureAudioContext();
      const now = ctx.currentTime + 0.015;
      const freqs = getChordFrequenciesHz(chord, intervalsOverride);
      const perNoteGain = Math.min(0.11, 0.34 / Math.max(1, freqs.length));

      freqs.forEach((freq, idx) => {
        playSynthTone(ctx, now + idx * 0.032, freq, durationSec, {
          gain: perNoteGain,
        });
      });
    },
    [],
  );

  const spec = TIME_SIGNATURE_SPECS[timeSignature];
  const quartersPerMeasure = spec.quartersPerBar;

  const { scheduledSlots, totalChartQuarters } = useMemo(() => {
    if (!chart) {
      return {
        scheduledSlots: [] as ScheduledSlotHit[],
        totalChartQuarters: 0,
      };
    }

    const hits: ScheduledSlotHit[] = [];
    let lastMeasureSlots: ChartChordSlot[] | null = null;

    chart.measures.forEach((measure, mIdx) => {
      const sourceSlots =
        measure.isRepeatMeasure && lastMeasureSlots && lastMeasureSlots.length > 0
          ? lastMeasureSlots
          : measure.slots;

      if (!measure.isRepeatMeasure && measure.slots.length > 0) {
        lastMeasureSlots = measure.slots;
      }

      const measureStartQuarter = mIdx * quartersPerMeasure;
      let offsetInMeasure = 0;

      sourceSlots.forEach((slot, sIdx) => {
        hits.push({
          measureIndex: mIdx,
          slotIndex: sIdx,
          slot,
          isRest: isRestSlot(slot),
          startQuarterInChart: measureStartQuarter + offsetInMeasure,
          durationQuarters: slot.durationBeats,
        });
        offsetInMeasure += slot.durationBeats;
      });
    });

    const totalQuarters = chart.measures.length * quartersPerMeasure;
    return { scheduledSlots: hits, totalChartQuarters: totalQuarters };
  }, [chart, quartersPerMeasure]);

  const scheduleBeatRef = useRef(
    (
      _event: {
        time: number;
        beatInBar: number;
        barNumber: number;
        beatDurationSeconds: number;
      },
      _ctx: AudioContext,
    ) => {},
  );

  scheduleBeatRef.current = (event, ctx) => {
    if (!chart || totalChartQuarters <= 0) return;

    const quarterStepSeconds =
      event.beatDurationSeconds / spec.beatUnitInQuarters;
    const stepInQuarters = spec.beatUnitInQuarters;
    const currentQuarterInLoop =
      totalQuartersElapsedRef.current % totalChartQuarters;

    if (currentQuarterInLoop === 0) {
      triggeredSlotKeysRef.current.clear();
    }

    const stepEndInLoop = currentQuarterInLoop + stepInQuarters;
    const loopCycle = Math.floor(
      totalQuartersElapsedRef.current / totalChartQuarters,
    );

    for (const hit of scheduledSlots) {
      const key = `${loopCycle}-${hit.measureIndex}-${hit.slotIndex}`;
      const hitsInsideThisStep =
        hit.startQuarterInChart >= currentQuarterInLoop - 1e-6 &&
        hit.startQuarterInChart < stepEndInLoop - 1e-6;

      if (hitsInsideThisStep && !triggeredSlotKeysRef.current.has(key)) {
        triggeredSlotKeysRef.current.add(key);

        const deltaQuartersIntoStep = Math.max(
          0,
          hit.startQuarterInChart - currentQuarterInLoop,
        );
        const exactTime =
          event.time + deltaQuartersIntoStep * quarterStepSeconds;

        if (chordAudioEnabled && !hit.isRest) {
          const freqs = getChordFrequenciesHz(hit.slot.chord);
          const perNoteGain = Math.min(0.1, 0.32 / Math.max(1, freqs.length));

          if (compingEnabled && hit.durationQuarters >= 1.5) {
            const firstDur = Math.min(0.45, 1.25 * quarterStepSeconds);
            freqs.forEach((freq, idx) => {
              playSynthTone(ctx, exactTime + idx * 0.025, freq, firstDur, {
                gain: perNoteGain,
              });
            });

            const secondOffset = 1.5 * quarterStepSeconds;
            if (
              secondOffset <
              hit.durationQuarters * quarterStepSeconds - 0.1
            ) {
              const secondDur = Math.max(
                0.22,
                (hit.durationQuarters - 1.5) * quarterStepSeconds * 0.85,
              );
              freqs.forEach((freq, idx) => {
                playSynthTone(
                  ctx,
                  exactTime + secondOffset + idx * 0.025,
                  freq,
                  secondDur,
                  {
                    gain: perNoteGain * 0.85,
                  },
                );
              });
            }
          } else {
            const chordDurSec = Math.max(
              0.2,
              hit.durationQuarters * quarterStepSeconds * 0.88,
            );
            freqs.forEach((freq, idx) => {
              playSynthTone(ctx, exactTime + idx * 0.028, freq, chordDurSec, {
                gain: perNoteGain,
              });
            });
          }
        }

        const delayMs = Math.max(0, (exactTime - ctx.currentTime) * 1000);
        const timer = window.setTimeout(() => {
          if (schedulerRef.current?.isRunning()) {
            setActivePosition({
              measureIndex: hit.measureIndex,
              slotIndex: hit.slotIndex,
            });
          }
        }, delayMs);
        highlightTimersRef.current.push(timer);
      }
    }

    totalQuartersElapsedRef.current += stepInQuarters;
  };

  useEffect(() => {
    const scheduler = new LookaheadScheduler({
      bpm,
      timeSignature,
      metronomeEnabled,
      loop: loopEnabled,
      onScheduleBeat: (event, ctx) => {
        scheduleBeatRef.current(event, ctx);
      },
      onPlaybackEnd: () => {
        clearTimers();
        totalQuartersElapsedRef.current = 0;
        triggeredSlotKeysRef.current.clear();
        setIsPlaying(false);
        setActivePosition({ measureIndex: null, slotIndex: null });
      },
    });

    schedulerRef.current = scheduler;

    return () => {
      clearTimers();
      scheduler.stop();
      schedulerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    schedulerRef.current?.setTimeSignature(timeSignature);
  }, [timeSignature]);

  useEffect(() => {
    schedulerRef.current?.setMetronomeEnabled(metronomeEnabled);
  }, [metronomeEnabled]);

  useEffect(() => {
    schedulerRef.current?.setLoop(loopEnabled);
  }, [loopEnabled]);

  const start = useCallback(async () => {
    const scheduler = schedulerRef.current;
    if (!scheduler || !chart || chart.measures.length === 0) return;

    clearTimers();
    totalQuartersElapsedRef.current = 0;
    triggeredSlotKeysRef.current.clear();
    scheduler.setTimeSignature(timeSignature);
    scheduler.setBpm(bpm);
    scheduler.setMetronomeEnabled(metronomeEnabled);
    scheduler.setLoop(loopEnabled);
    await scheduler.start();
    setIsPlaying(true);
  }, [chart, timeSignature, bpm, metronomeEnabled, loopEnabled, clearTimers]);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      stop();
    } else {
      await start();
    }
  }, [isPlaying, stop, start]);

  return {
    isPlaying,
    activeMeasureIndex: activePosition.measureIndex,
    activeSlotIndex: activePosition.slotIndex,
    playChordNow,
    start,
    stop,
    togglePlay,
  };
}