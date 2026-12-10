export interface SynthToneOptions {
  /** Oscillator waveform; defaults to 'triangle' for a warm, clear tone. */
  waveform?: OscillatorType;
  /** Peak gain (0.0 to 1.0); defaults to 0.25. */
  gain?: number;
  /** When true, no sound is scheduled (rest/silence). */
  isRest?: boolean;
}

/**
 * Schedules a crisp metronome click at an exact AudioContext timestamp.
 * Beat 1 uses a higher pitch (1200 Hz) than remaining beats (800 Hz).
 */
export function playMetronomeClick(
  ctx: AudioContext,
  time: number,
  isDownbeat: boolean,
): void {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(isDownbeat ? 1200 : 800, time);

  const peakGain = isDownbeat ? 0.45 : 0.28;
  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, time + 0.002);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + 0.05);
}

/**
 * Schedules a clean synth tone at an exact AudioContext timestamp.
 * Accepts frequency in Hz and duration in seconds; safely no-ops on rests or invalid values.
 * Designed for Phase 1 rhythm beeps as well as Phase 2/3 pitched notes and chords.
 */
export function playSynthTone(
  ctx: AudioContext,
  time: number,
  frequencyHz: number,
  durationSeconds: number,
  options: SynthToneOptions = {},
): void {
  const { waveform = 'triangle', gain = 0.25, isRest = false } = options;

  if (isRest || frequencyHz <= 0 || durationSeconds <= 0) {
    return;
  }

  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = waveform;
  osc.frequency.setValueAtTime(frequencyHz, time);

  const attack = Math.min(0.01, durationSeconds * 0.2);
  const release = Math.min(0.03, durationSeconds * 0.3);
  const sustainEnd = Math.max(time + attack, time + durationSeconds - release);

  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(gain, time + attack);
  gainNode.gain.setValueAtTime(gain, sustainEnd);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + durationSeconds);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + durationSeconds + 0.01);
}
