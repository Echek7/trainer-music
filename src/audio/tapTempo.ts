export const MIN_BPM = 40;
export const MAX_BPM = 200;

/** Clamps any BPM value into the supported [40, 200] range. */
export function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

export interface TapTempoTracker {
  /** Records a tap and returns the computed BPM once at least 2 taps are available, or null on the first tap. */
  tap: (nowMs?: number) => number | null;
  /** Clears recorded tap timestamps. */
  reset: () => void;
}

/**
 * Creates a tap-tempo calculator that averages recent tap intervals
 * and resets automatically if more than `resetThresholdMs` elapses between taps.
 */
export function createTapTempo(
  resetThresholdMs = 2000,
  maxSamples = 6,
): TapTempoTracker {
  let taps: number[] = [];

  return {
    tap(nowMs = performance.now()): number | null {
      if (taps.length > 0 && nowMs - taps[taps.length - 1] > resetThresholdMs) {
        taps = [];
      }

      taps.push(nowMs);
      if (taps.length > maxSamples) {
        taps.shift();
      }

      if (taps.length < 2) {
        return null;
      }

      let totalInterval = 0;
      for (let i = 1; i < taps.length; i++) {
        totalInterval += taps[i] - taps[i - 1];
      }

      const avgMs = totalInterval / (taps.length - 1);
      if (avgMs <= 0) {
        return null;
      }

      return clampBpm(60000 / avgMs);
    },

    reset(): void {
      taps = [];
    },
  };
}
