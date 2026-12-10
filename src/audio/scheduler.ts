import type { RhythmPattern, TimeSignature } from '../types';
import { ensureAudioContext } from './context';
import { playMetronomeClick, playSynthTone } from './synth';
import { clampBpm } from './tapTempo';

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
  /** Fired when a non-looping pattern finishes playback. */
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
 * Uses a lightweight timer only to wake up and schedule audio events onto
 * `AudioContext.currentTime` ahead of playback, ensuring sample-accurate timing
 * for both the metronome and rhythmic pattern playback.
 */
export class LookaheadScheduler {
  private bpm: number;
  private timeSignature: TimeSignature;
  private metronomeEnabled: boolean;
  private loop: boolean;
  private pattern: RhythmPattern | null;
  private rhythmFrequencyHz: number;
  private readonly lookaheadMs: number;
  private readonly scheduleAheadSeconds: number;
  private readonly onScheduleBeat?: (event: BeatEvent, ctx: AudioContext) => void;
  private readonly onActiveEventChange?: (eventIndex: number | null) => void;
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

  constructor(options: SchedulerOptions = {}) {
    this.bpm = clampBpm(options.bpm ?? 100);
    this.timeSignature = options.timeSignature ?? '4/4';
    this.metronomeEnabled = options.metronomeEnabled ?? true;
    this.loop = options.loop ?? true;
    this.pattern = options.pattern ?? null;
    this.rhythmFrequencyHz = options.rhythmFrequencyHz ?? 392.0;
    this.lookaheadMs = options.lookaheadMs ?? 25;
    this.scheduleAheadSeconds = options.scheduleAheadSeconds ?? 0.1;
    this.onScheduleBeat = options.onScheduleBeat;
    this.onActiveEventChange = options.onActiveEventChange;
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

  private scheduleLoop(): void {
    if (!this.running || !this.ctx) {
      return;
    }

    const horizon = this.ctx.currentTime + this.scheduleAheadSeconds;

    // 1. Schedule metronome beats
    while (this.nextBeatTime < horizon && !this.patternDoneScheduling) {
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

    // 2. Schedule rhythm pattern events
    const events = this.pattern?.events;
    if (!events || events.length === 0) {
      return;
    }

    while (!this.patternDoneScheduling && this.nextPatternEventTime < horizon) {
      const idx = this.currentEventIndex;
      const event = events[idx];
      const eventDurationSec =
        event.durationBeats * this.getQuarterDurationSeconds();

      if (!event.isRest) {
        // Leave a slight gap between repeated notes for crisp rhythmic articulation
        const toneDuration = Math.max(0.035, eventDurationSec * 0.85);
        const freq = event.accent
          ? this.rhythmFrequencyHz * 1.12246 // +2 semitones for accented figures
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
