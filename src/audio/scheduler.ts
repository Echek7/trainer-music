import type { TimeSignature } from '../types';
import { ensureAudioContext } from './context';
import { playMetronomeClick } from './synth';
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
  /** How often the lookahead loop checks for upcoming events (ms). */
  lookaheadMs?: number;
  /** How far ahead into the AudioContext timeline to schedule events (seconds). */
  scheduleAheadSeconds?: number;
  /** Optional callback invoked when a beat is scheduled (for UI sync or phase playback). */
  onScheduleBeat?: (event: BeatEvent, ctx: AudioContext) => void;
}

interface TimeSignatureSpec {
  beatsPerBar: number;
  /** Beat length relative to a quarter note (1 = quarter, 0.5 = eighth). */
  beatUnitInQuarters: number;
}

const TIME_SIGNATURE_SPECS: Record<TimeSignature, TimeSignatureSpec> = {
  '2/4': { beatsPerBar: 2, beatUnitInQuarters: 1 },
  '3/4': { beatsPerBar: 3, beatUnitInQuarters: 1 },
  '4/4': { beatsPerBar: 4, beatUnitInQuarters: 1 },
  '6/8': { beatsPerBar: 6, beatUnitInQuarters: 0.5 },
};

/**
 * Web Audio API lookahead scheduler.
 * Uses a lightweight timer only to wake up and schedule audio events onto
 * `AudioContext.currentTime` ahead of playback, ensuring sample-accurate timing.
 */
export class LookaheadScheduler {
  private bpm: number;
  private timeSignature: TimeSignature;
  private metronomeEnabled: boolean;
  private readonly lookaheadMs: number;
  private readonly scheduleAheadSeconds: number;
  private readonly onScheduleBeat?: (event: BeatEvent, ctx: AudioContext) => void;

  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private running = false;
  private nextNoteTime = 0;
  private currentBeatInBar = 0;
  private currentBar = 1;

  constructor(options: SchedulerOptions = {}) {
    this.bpm = clampBpm(options.bpm ?? 100);
    this.timeSignature = options.timeSignature ?? '4/4';
    this.metronomeEnabled = options.metronomeEnabled ?? true;
    this.lookaheadMs = options.lookaheadMs ?? 25;
    this.scheduleAheadSeconds = options.scheduleAheadSeconds ?? 0.1;
    this.onScheduleBeat = options.onScheduleBeat;
  }

  async start(): Promise<void> {
    if (this.running) {
      return;
    }

    this.ctx = await ensureAudioContext();
    this.running = true;
    this.currentBeatInBar = 0;
    this.currentBar = 1;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    this.scheduleLoop();
    this.timerId = window.setInterval(() => this.scheduleLoop(), this.lookaheadMs);
  }

  stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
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

  private getBeatDurationSeconds(): number {
    const { beatUnitInQuarters } = TIME_SIGNATURE_SPECS[this.timeSignature];
    return (60 / this.bpm) * beatUnitInQuarters;
  }

  private scheduleLoop(): void {
    if (!this.running || !this.ctx) {
      return;
    }

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSeconds) {
      const beatDurationSeconds = this.getBeatDurationSeconds();
      const beatEvent: BeatEvent = {
        beatInBar: this.currentBeatInBar,
        barNumber: this.currentBar,
        time: this.nextNoteTime,
        beatDurationSeconds,
      };

      if (this.metronomeEnabled) {
        playMetronomeClick(this.ctx, this.nextNoteTime, this.currentBeatInBar === 0);
      }

      this.onScheduleBeat?.(beatEvent, this.ctx);

      this.advanceBeat(beatDurationSeconds);
    }
  }

  private advanceBeat(beatDurationSeconds: number): void {
    const { beatsPerBar } = TIME_SIGNATURE_SPECS[this.timeSignature];
    this.nextNoteTime += beatDurationSeconds;
    this.currentBeatInBar += 1;
    if (this.currentBeatInBar >= beatsPerBar) {
      this.currentBeatInBar = 0;
      this.currentBar += 1;
    }
  }
}
