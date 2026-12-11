import type { RhythmPattern, TimeSignature } from '../types';
import { ensureAudioContext } from './context';
import { playMetronomeClick, playSynthTone } from './synth';
import { clampBpm } from './tapTempo';

export type MelodicSubdivision = 'quarter' | 'eighth' | 'triplet' | 'sixteenth';

export const SUBDIVISION_BEATS: Record<MelodicSubdivision, number> = {
  quarter: 1,
  eighth: 0.5,
  triplet: 1 / 3,
  sixteenth: 0.25,
};

export interface MelodicNoteEvent {
  frequencyHz: number;
  /** Optional explicit duration in quarter-note beats; falls back to active subdivision. */
  durationBeats?: number;
  /** Number of active subdivision steps to sustain this note (e.g., 2+ for tied tail notes). */
  stepUnits?: number;
  isRest?: boolean;
  accent?: boolean;
}

export interface BeatEvent {
  /** 0-based beat index within the current measure. */
  beatInBar: number;
  /** 1-based measure counter since playback started. */
  barNumber: number;
  /** Exact AudioContext time at which the beat is scheduled. */
  time: number;
  /** Duration of this beat in seconds. */
  beatDurationSeconds: number;
}

export interface SchedulerOptions {
  bpm?: number;
  timeSignature?: TimeSignature;
  metronomeEnabled?: boolean;
  loop?: boolean;
  pattern?: RhythmPattern | null;
  melodicSequence?: MelodicNoteEvent[] | null;
  subdivision?: MelodicSubdivision;
  /** Base pitch in Hz for Phase 1 rhythm tones (defaults to 392 Hz / G4). */
  rhythmFrequencyHz?: number;
  /** How often the lookahead loop checks for upcoming events (ms). */
  lookaheadMs?: number;
  /** How far ahead into the AudioContext timeline to schedule events (seconds). */
  scheduleAheadSeconds?: number;
  /** Optional callback invoked when a beat is scheduled. */
  onScheduleBeat?: (event: BeatEvent, ctx: AudioContext) => void;
  /** Synchronized UI callback fired when a rhythm event becomes active (or null on stop). */
  onActiveEventChange?: (eventIndex: number | null) => void;
  /** Synchronized UI callback fired when a melodic step becomes active (or null on stop). */
  onActiveMelodicStepChange?: (stepIndex: number | null) => void;
  /** Fired when a non-looping pattern or melodic sequence finishes playback. */
  onPlaybackEnd?: () => void;
}

interface TimeSignatureSpec {
  beatsPerBar: number;
  /** Beat length relative to a quarter note (1 = quarter, 0.5 = eighth). */
  beatUnitInQuarters: number;
  /** Total quarter-note beats per measure. */
  quartersPerBar: number;
}

export const TIME_SIGNATURE_SPECS: Record<TimeSignature, TimeSignatureSpec> = {
  '2/4': { beatsPerBar: 2, beatUnitInQuarters: 1, quartersPerBar: 2 },
  '3/4': { beatsPerBar: 3, beatUnitInQuarters: 1, quartersPerBar: 3 },
  '4/4': { beatsPerBar: 4, beatUnitInQuarters: 1, quartersPerBar: 4 },
  '6/8': { beatsPerBar: 6, beatUnitInQuarters: 0.5, quartersPerBar: 3 },
};

/**
 * Web Audio API lookahead scheduler.
 * Schedules metronome clicks, Phase 1 rhythm patterns, and Phase 2 melodic/subdivision
 * sequences onto `AudioContext.currentTime` ahead of playback.
 */
export class LookaheadScheduler {
  private bpm: number;
  private timeSignature: TimeSignature;
  private metronomeEnabled: boolean;
  private loop: boolean;
  private pattern: RhythmPattern | null;
  private melodicSequence: MelodicNoteEvent[] | null;
  private subdivision: MelodicSubdivision;
  private rhythmFrequencyHz: number;
  private readonly lookaheadMs: number;
  private readonly scheduleAheadSeconds: number;
  private readonly onScheduleBeat?: (event: BeatEvent, ctx: AudioContext) => void;
  private readonly onActiveEventChange?: (eventIndex: number | null) => void;
  private readonly onActiveMelodicStepChange?: (stepIndex: number | null) => void;
  private readonly onPlaybackEnd?: () => void;

  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private uiTimeouts = new Set<number>();
  private running = false;

  // Metronome timeline state
  private nextBeatTime = 0;
  private currentBeatInBar = 0;
  private currentBar = 1;

  // Rhythm pattern timeline state
  private nextPatternEventTime = 0;
  private currentEventIndex = 0;
  private patternDoneScheduling = false;

  // Melodic sequence timeline state (beat-grid locked for zero triplet drift)
  private melodicBeatStartTime = 0;
  private melodicSubStepInBeat = 0;
  private nextMelodicEventTime = 0;
  private currentMelodicIndex = 0;
  private melodicDoneScheduling = false;

  constructor(options: SchedulerOptions = {}) {
    this.bpm = clampBpm(options.bpm ?? 100);
    this.timeSignature = options.timeSignature ?? '4/4';
    this.metronomeEnabled = options.metronomeEnabled ?? true;
    this.loop = options.loop ?? true;
    this.pattern = options.pattern ?? null;
    this.melodicSequence = options.melodicSequence ?? null;
    this.subdivision = options.subdivision ?? 'eighth';
    this.rhythmFrequencyHz = options.rhythmFrequencyHz ?? 392.0;
    this.lookaheadMs = options.lookaheadMs ?? 25;
    this.scheduleAheadSeconds = options.scheduleAheadSeconds ?? 0.1;
    this.onScheduleBeat = options.onScheduleBeat;
    this.onActiveEventChange = options.onActiveEventChange;
    this.onActiveMelodicStepChange = options.onActiveMelodicStepChange;
    this.onPlaybackEnd = options.onPlaybackEnd;
  }

  async start(): Promise<void> {
    if (this.running) {
      return;
    }

    this.ctx = await ensureAudioContext();
    this.running = true;

    const anchorTime = this.ctx.currentTime + 0.05;
    this.currentBeatInBar = 0;
    this.currentBar = 1;
    this.nextBeatTime = anchorTime;

    this.currentEventIndex = 0;
    this.nextPatternEventTime = anchorTime;
    this.patternDoneScheduling = false;

    this.currentMelodicIndex = 0;
    this.melodicBeatStartTime = anchorTime;
    this.melodicSubStepInBeat = 0;
    this.nextMelodicEventTime = anchorTime;
    this.melodicDoneScheduling = false;

    this.scheduleLoop();
    this.timerId = window.setInterval(() => this.scheduleLoop(), this.lookaheadMs);
  }

  stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    for (const id of this.uiTimeouts) {
      window.clearTimeout(id);
    }
    this.uiTimeouts.clear();
    this.onActiveEventChange?.(null);
    this.onActiveMelodicStepChange?.(null);
  }

  isRunning(): boolean {
    return this.running;
  }

  getBpm(): number {
    return this.bpm;
  }

  setBpm(bpm: number): void {
    this.bpm = clampBpm(bpm);
  }

  getTimeSignature(): TimeSignature {
    return this.timeSignature;
  }

  setTimeSignature(timeSignature: TimeSignature): void {
    this.timeSignature = timeSignature;
    const { beatsPerBar } = TIME_SIGNATURE_SPECS[this.timeSignature];
    if (this.currentBeatInBar >= beatsPerBar) {
      this.currentBeatInBar = 0;
    }
  }

  isMetronomeEnabled(): boolean {
    return this.metronomeEnabled;
  }

  setMetronomeEnabled(enabled: boolean): void {
    this.metronomeEnabled = enabled;
  }

  isLoopEnabled(): boolean {
    return this.loop;
  }

  setLoop(loop: boolean): void {
    this.loop = loop;
  }

  setPattern(pattern: RhythmPattern | null): void {
    this.pattern = pattern;
    if (pattern) {
      this.setTimeSignature(pattern.timeSignature);
    }
  }

  setMelodicSequence(
    notes: MelodicNoteEvent[] | null,
    subdivision?: MelodicSubdivision,
  ): void {
    this.melodicSequence = notes;
    if (subdivision) {
      this.subdivision = subdivision;
    }
    this.currentMelodicIndex = 0;
  }

  getSubdivision(): MelodicSubdivision {
    return this.subdivision;
  }

  setSubdivision(subdivision: MelodicSubdivision): void {
    this.subdivision = subdivision;
  }

  private getQuarterDurationSeconds(): number {
    return 60 / this.bpm;
  }

  private getBeatDurationSeconds(): number {
    const { beatUnitInQuarters } = TIME_SIGNATURE_SPECS[this.timeSignature];
    return this.getQuarterDurationSeconds() * beatUnitInQuarters;
  }

  private scheduleUiCallback(audioTime: number, fn: () => void): void {
    if (!this.ctx) return;
    const delayMs = Math.max(0, (audioTime - this.ctx.currentTime) * 1000);
    const id = window.setTimeout(() => {
      this.uiTimeouts.delete(id);
      if (this.running) {
        fn();
      }
    }, delayMs);
    this.uiTimeouts.add(id);
  }

  private isNonLoopingSequenceFinished(): boolean {
    const hasPattern = Boolean(this.pattern?.events.length);
    const hasMelodic = Boolean(this.melodicSequence?.length);
    if (hasPattern && !this.patternDoneScheduling) return false;
    if (hasMelodic && !this.melodicDoneScheduling) return false;
    return hasPattern || hasMelodic;
  }

  private scheduleLoop(): void {
    if (!this.running || !this.ctx) {
      return;
    }

    const horizon = this.ctx.currentTime + this.scheduleAheadSeconds;
    const allDone = this.isNonLoopingSequenceFinished();

    // 1. Schedule metronome beats
    while (this.nextBeatTime < horizon && !allDone) {
      const beatDurationSeconds = this.getBeatDurationSeconds();
      const beatEvent: BeatEvent = {
        beatInBar: this.currentBeatInBar,
        barNumber: this.currentBar,
        time: this.nextBeatTime,
        beatDurationSeconds,
      };

      if (this.metronomeEnabled) {
        const isDownbeat = this.currentBeatInBar === 0;
        const isCompoundSecondary =
          this.timeSignature === '6/8' && this.currentBeatInBar === 3;
        playMetronomeClick(
          this.ctx,
          this.nextBeatTime,
          isDownbeat,
          isCompoundSecondary,
        );
      }

      this.onScheduleBeat?.(beatEvent, this.ctx);
      this.advanceBeat(beatDurationSeconds);
    }

    // 2. Schedule Phase 1 rhythm pattern events (with tie prolongation support)
    const events = this.pattern?.events;
    if (events && events.length > 0) {
      while (!this.patternDoneScheduling && this.nextPatternEventTime < horizon) {
        const idx = this.currentEventIndex;
        const event = events[idx];
        const eventDurationSec =
          event.durationBeats * this.getQuarterDurationSeconds();

        const prevEvent = idx > 0 ? events[idx - 1] : undefined;
        const isTiedContinuation = Boolean(
          prevEvent?.tiedToNext && !prevEvent.isRest,
        );

        if (!event.isRest && !isTiedContinuation) {
          let totalTiedBeats = event.durationBeats;
          let lookIdx = idx;
          while (
            lookIdx < events.length - 1 &&
            events[lookIdx].tiedToNext &&
            !events[lookIdx + 1].isRest
          ) {
            lookIdx += 1;
            totalTiedBeats += events[lookIdx].durationBeats;
          }

          const totalDurationSec =
            totalTiedBeats * this.getQuarterDurationSeconds();
          const toneDuration = Math.max(0.035, totalDurationSec * 0.9);
          const freq = event.accent
            ? this.rhythmFrequencyHz * 1.12246
            : this.rhythmFrequencyHz;
          playSynthTone(this.ctx, this.nextPatternEventTime, freq, toneDuration, {
            gain: event.accent ? 0.28 : 0.21,
          });
        }

        this.scheduleUiCallback(this.nextPatternEventTime, () => {
          this.onActiveEventChange?.(idx);
        });

        this.nextPatternEventTime += eventDurationSec;
        this.currentEventIndex += 1;

        if (this.currentEventIndex >= events.length) {
          if (this.loop) {
            this.currentEventIndex = 0;
          } else {
            this.patternDoneScheduling = true;
            const endTime = this.nextPatternEventTime;
            this.scheduleUiCallback(endTime, () => {
              this.stop();
              this.onPlaybackEnd?.();
            });
          }
        }
      }
    }

    // 3. Schedule Phase 2 melodic sequence events with beat-grid-locked subdivision
    const melodic = this.melodicSequence;
    if (melodic && melodic.length > 0) {
      const subdivisionsPerBeat: Record<MelodicSubdivision, number> = {
        quarter: 1,
        eighth: 2,
        triplet: 3,
        sixteenth: 4,
      };
      const stepsPerBeat = subdivisionsPerBeat[this.subdivision];
      const quarterSec = this.getQuarterDurationSeconds();

      while (!this.melodicDoneScheduling && this.nextMelodicEventTime < horizon) {
        const idx = this.currentMelodicIndex;
        const note = melodic[idx];
        const stepUnits = Math.max(1, note.stepUnits ?? 1);
        const noteDurationSec =
          note.durationBeats !== undefined
            ? note.durationBeats * quarterSec
            : (stepUnits * quarterSec) / stepsPerBeat;

        if (!note.isRest && note.frequencyHz > 0) {
          const gate = stepUnits > 1 ? 0.92 : 0.7;
          const toneDuration = Math.min(
            Math.max(0.025, noteDurationSec - 0.008),
            Math.max(0.032, noteDurationSec * gate),
          );
          const isBeatDownbeat = this.melodicSubStepInBeat === 0;
          const gain = isBeatDownbeat ? 0.34 : note.accent ? 0.2 : 0.17;
          playSynthTone(
            this.ctx,
            this.nextMelodicEventTime,
            note.frequencyHz,
            toneDuration,
            { gain },
          );
        }

        this.scheduleUiCallback(this.nextMelodicEventTime, () => {
          this.onActiveMelodicStepChange?.(idx);
        });

        const prevMelodicTime = this.nextMelodicEventTime;
        if (note.durationBeats !== undefined) {
          this.nextMelodicEventTime += noteDurationSec;
          this.melodicBeatStartTime = this.nextMelodicEventTime;
          this.melodicSubStepInBeat = 0;
        } else {
          this.melodicSubStepInBeat += stepUnits;
          if (this.melodicSubStepInBeat >= stepsPerBeat) {
            const beatsAdvanced = Math.floor(
              this.melodicSubStepInBeat / stepsPerBeat,
            );
            this.melodicSubStepInBeat %= stepsPerBeat;
            this.melodicBeatStartTime += beatsAdvanced * quarterSec;
          }
          const computedNext =
            this.melodicBeatStartTime +
            (this.melodicSubStepInBeat * quarterSec) / stepsPerBeat;
          this.nextMelodicEventTime = Math.max(
            prevMelodicTime + 0.01,
            computedNext,
          );
        }

        this.currentMelodicIndex += 1;

        if (this.currentMelodicIndex >= melodic.length) {
          if (this.loop) {
            this.currentMelodicIndex = 0;
          } else {
            this.melodicDoneScheduling = true;
            const endTime = this.nextMelodicEventTime;
            this.scheduleUiCallback(endTime, () => {
              this.stop();
              this.onPlaybackEnd?.();
            });
          }
        }
      }
    }
  }

  private advanceBeat(beatDurationSeconds: number): void {
    const { beatsPerBar } = TIME_SIGNATURE_SPECS[this.timeSignature];
    this.nextBeatTime += beatDurationSeconds;
    this.currentBeatInBar += 1;
    if (this.currentBeatInBar >= beatsPerBar) {
      this.currentBeatInBar = 0;
      this.currentBar += 1;
    }
  }
}