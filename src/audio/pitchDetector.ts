const NOTE_STRINGS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export interface PitchReading {
  frequencyHz: number;
  noteName: string;
  midi: number;
  cents: number; // -50 a +50 respecto a la nota cromática más cercana
  clarity: number;
}

export function frequencyToPitchReading(freq: number, clarity = 1): PitchReading | null {
  if (!Number.isFinite(freq) || freq < 25 || freq > 1600) {
    return null;
  }

  const exactMidi = 69 + 12 * Math.log2(freq / 440);
  const nearestMidi = Math.round(exactMidi);
  const cents = Math.round((exactMidi - nearestMidi) * 100);
  const noteIndex = ((nearestMidi % 12) + 12) % 12;
  const octave = Math.floor(nearestMidi / 12) - 1;

  return {
    frequencyHz: freq,
    noteName: `${NOTE_STRINGS[noteIndex]}${octave}`,
    midi: nearestMidi,
    cents,
    clarity,
  };
}

function computeRms(buffer: Float32Array): number {
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / buffer.length);
}

function normalizedLagCorr(buffer: Float32Array, lag: number, step = 1): number {
  let sum = 0;
  let normA = 0;
  let normB = 0;
  const limit = buffer.length - lag;

  for (let i = 0; i < limit; i += step) {
    const a = buffer[i];
    const b = buffer[i + lag];
    sum += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denom = Math.sqrt(normA * normB);
  return denom > 0 ? sum / denom : 0;
}

/**
 * Autocorrelación con refinamiento parabólico optimizada para guitarra y bajo.
 * Usa un paso de muestreo adaptativo en graves para mantener fluidez en UI.
 */
export function detectFundamentalFrequency(
  buffer: Float32Array,
  sampleRate: number,
  minFreq = 27,
  maxFreq = 1200,
): { frequencyHz: number; clarity: number } | null {
  const rms = computeRms(buffer);
  if (rms < 0.01) {
    return null;
  }

  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(buffer.length - 3, Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag) {
    return null;
  }

  // En buffers grandes (4096/8192), saltar muestras en la búsqueda gruesa acelera mucho
  const coarseStep = buffer.length >= 4096 ? 2 : 1;

  let bestLag = -1;
  let bestCorrelation = -1;

  for (let lag = minLag; lag <= maxLag; lag++) {
    const corr = normalizedLagCorr(buffer, lag, coarseStep);
    if (corr > bestCorrelation) {
      bestCorrelation = corr;
      bestLag = lag;
    }
  }

  if (bestLag <= 0 || bestCorrelation < 0.84) {
    return null;
  }

  // Refinar correlación exacta (step = 1) en el entorno inmediato del mejor lag
  let exactBestLag = bestLag;
  let exactBestCorr = -1;
  const searchStart = Math.max(minLag, bestLag - 2);
  const searchEnd = Math.min(maxLag, bestLag + 2);

  for (let lag = searchStart; lag <= searchEnd; lag++) {
    const corr = normalizedLagCorr(buffer, lag, 1);
    if (corr > exactBestCorr) {
      exactBestCorr = corr;
      exactBestLag = lag;
    }
  }

  if (exactBestCorr < 0.84) {
    return null;
  }

  // Interpolación parabólica para afinar la lectura en cents
  const prevCorr =
    exactBestLag > minLag
      ? normalizedLagCorr(buffer, exactBestLag - 1, 1)
      : exactBestCorr;
  const nextCorr =
    exactBestLag < maxLag
      ? normalizedLagCorr(buffer, exactBestLag + 1, 1)
      : exactBestCorr;

  const denom = 2 * (prevCorr - 2 * exactBestCorr + nextCorr);
  const delta = denom !== 0 ? (prevCorr - nextCorr) / denom : 0;
  const refinedLag = exactBestLag + Math.max(-0.5, Math.min(0.5, delta));

  return {
    frequencyHz: sampleRate / refinedLag,
    clarity: exactBestCorr,
  };
}