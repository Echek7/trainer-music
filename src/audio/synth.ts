export interface SynthToneOptions {
  /** Oscillator waveform; defaults to 'triangle' for a warm, clear tone. */
  waveform?: OscillatorType;
  /** Peak gain (0.0 to 1.0); defaults to 0.22. */
  gain?: number;
  /** When true, no sound is scheduled (rest/silence). */
  isRest?: boolean;
  /** Low-pass filter cutoff in Hz to keep the tone warm and non-shrill. */
  filterCutoffHz?: number;
}

/**
 * Schedules a crisp metronome click at an exact AudioContext timestamp.
 * Beat 1 uses a higher pitch (1200 Hz); secondary compound accents (e.g. beat 4 in 6/8)
 * use 960 Hz; remaining beats use 760 Hz.
 */
export function playMetronomeClick(
  ctx: AudioContext,
  time: number,
  isDownbeat: boolean,
  isSecondaryAccent = false,
): void {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = 'sine';
  const freq = isDownbeat ? 1200 : isSecondaryAccent ? 960 : 760;
  osc.frequency.setValueAtTime(freq, time);

  const peakGain = isDownbeat ? 0.42 : isSecondaryAccent ? 0.3 : 0.22;
  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, time + 0.002);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + 0.048);
}

/**
 * Schedules a warm, clean synth tone at an exact AudioContext timestamp.
 * Accepts frequency in Hz and duration in seconds; safely no-ops on rests or invalid values.
 * Uses a gentle low-pass filter and soft envelope so repeated rhythm figures sound pleasant.
 */
export function playSynthTone(
  ctx: AudioContext,
  time: number,
  frequencyHz: number,
  durationSeconds: number,
  options: SynthToneOptions = {},
): void {
  const {
    waveform = 'triangle',
    gain = 0.22,
    isRest = false,
    filterCutoffHz = Math.max(1400, frequencyHz * 3.5),
  } = options;

  if (isRest || frequencyHz <= 0 || durationSeconds <= 0) {
    return;
  }

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gainNode = ctx.createGain();

  osc.type = waveform;
  osc.frequency.setValueAtTime(frequencyHz, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterCutoffHz, time);
  filter.Q.setValueAtTime(0.7, time);

  const attack = Math.min(0.012, durationSeconds * 0.2);
  const release = Math.min(0.04, durationSeconds * 0.35);
  const sustainEnd = Math.max(time + attack, time + durationSeconds - release);

  gainNode.gain.setValueAtTime(0.0001, time);
  gainNode.gain.exponentialRampToValueAtTime(gain, time + attack);
  gainNode.gain.setValueAtTime(gain, sustainEnd);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, time + durationSeconds);

  osc.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + durationSeconds + 0.015);
}
