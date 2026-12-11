import { useCallback, useEffect, useRef, useState } from 'react';
import { TIME_SIGNATURE_SPECS } from '../data/rhythmCells';
import type { RhythmLessonItem, TimeSignatureId } from '../types/rhythmLesson';

interface UseRhythmLessonPlayerOptions {
  item: RhythmLessonItem | null;
  timeSignature: TimeSignatureId;
  bpm: number;
  loop: boolean;
  metronomeEnabled: boolean;
}

export function useRhythmLessonPlayer({
  item,
  timeSignature,
  bpm,
  loop,
  metronomeEnabled,
}: UseRhythmLessonPlayerOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerIdRef = useRef<number | null>(null);
  const stepIndexRef = useRef<number>(0);
  const nextNoteTimeRef = useRef<number>(0);
  const highlightTimersRef = useRef<number[]>([]);

  const clearScheduledHighlights = useCallback(() => {
    highlightTimersRef.current.forEach((id) => window.clearTimeout(id));
    highlightTimersRef.current = [];
  }, []);

  const stop = useCallback(() => {
    setIsPlaying(false);
    setActiveStepIndex(null);
    stepIndexRef.current = 0;
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    clearScheduledHighlights();
  }, [clearScheduledHighlights]);

  const ensureAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const triggerTone = useCallback(
    (ctx: AudioContext, time: number, freq: number, durationSec: number, gainPeak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(gainPeak, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.03, durationSec));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + Math.max(0.04, durationSec + 0.01));
    },
    [],
  );

  const triggerClick = useCallback((ctx: AudioContext, time: number, isDownbeat: boolean) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 1100 : 760, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(isDownbeat ? 0.16 : 0.09, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.045);
  }, []);

  useEffect(() => {
    if (!isPlaying || !item || item.steps.length === 0) {
      return;
    }

    const ctx = ensureAudioContext();
    const spec = TIME_SIGNATURE_SPECS[timeSignature];
    const effectiveBpm = Math.min(200, Math.max(40, bpm));

    const beatDurationSec =
      spec.beatUnit === 'dotted-quarter' ? (60 / effectiveBpm) * 1.5 : 60 / effectiveBpm;
    const stepDurationSec = beatDurationSec / item.subdivisionPerBeat;
    const stepsPerBarInMeter = spec.beatsPerBar * item.subdivisionPerBeat;

    stepIndexRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.04;

    const scheduleStep = (stepIdx: number, when: number) => {
      const kind = item.steps[stepIdx];

      if (metronomeEnabled && stepIdx % item.subdivisionPerBeat === 0) {
        const isBarDownbeat = stepIdx % stepsPerBarInMeter === 0;
        triggerClick(ctx, when, isBarDownbeat);
      }

      if (kind === 'hit') {
        let sustainSteps = 1;
        for (let i = stepIdx + 1; i < item.steps.length; i++) {
          if (item.steps[i] === 'tie') sustainSteps++;
          else break;
        }
        triggerTone(ctx, when, 440, sustainSteps * stepDurationSec * 0.92, 0.22);
      }

      const delayMs = Math.max(0, (when - ctx.currentTime) * 1000);
      const timer = window.setTimeout(() => {
        setActiveStepIndex(stepIdx);
      }, delayMs);
      highlightTimersRef.current.push(timer);
    };

    const scheduler = () => {
      const lookaheadSec = 0.1;
      while (nextNoteTimeRef.current < ctx.currentTime + lookaheadSec) {
        const currentIdx = stepIndexRef.current;
        scheduleStep(currentIdx, nextNoteTimeRef.current);

        nextNoteTimeRef.current += stepDurationSec;
        const nextIdx = currentIdx + 1;

        if (nextIdx >= item.steps.length) {
          if (loop) {
            stepIndexRef.current = 0;
          } else {
            const endDelayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
            const stopTimer = window.setTimeout(() => {
              stop();
            }, endDelayMs);
            highlightTimersRef.current.push(stopTimer);
            if (timerIdRef.current !== null) {
              window.clearInterval(timerIdRef.current);
              timerIdRef.current = null;
            }
            return;
          }
        } else {
          stepIndexRef.current = nextIdx;
        }
      }
    };

    scheduler();
    timerIdRef.current = window.setInterval(scheduler, 25);

    return () => {
      if (timerIdRef.current !== null) {
        window.clearInterval(timerIdRef.current);
        timerIdRef.current = null;
      }
      clearScheduledHighlights();
    };
  }, [
    isPlaying,
    item,
    timeSignature,
    bpm,
    loop,
    metronomeEnabled,
    ensureAudioContext,
    triggerTone,
    triggerClick,
    clearScheduledHighlights,
    stop,
  ]);

  useEffect(() => {
    stop();
  }, [item?.id, stop]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stop();
    } else if (item) {
      ensureAudioContext();
      setIsPlaying(true);
    }
  }, [isPlaying, item, stop, ensureAudioContext]);

  return {
    isPlaying,
    activeStepIndex,
    togglePlay,
    stop,
  };
}