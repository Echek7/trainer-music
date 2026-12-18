import type { ChartMeasure, MeasureMetricStatus } from '../types/music';
import type { TimeSignature } from '../types/rhythm';

const EPSILON = 1e-6;

export const TIME_SIGNATURE_QUARTERS_PER_BAR: Record<TimeSignature, number> = {
  '2/4': 2,
  '3/4': 3,
  '4/4': 4,
  '6/8': 3,
};

export interface MeasureValidationResult {
  status: MeasureMetricStatus;
  actualBeats: number;
  expectedBeats: number;
  deltaBeats: number;
}

export function getMeasureCapacityBeats(timeSignature: TimeSignature): number {
  return TIME_SIGNATURE_QUARTERS_PER_BAR[timeSignature];
}

export function getMeasureDurationBeats(measure: ChartMeasure): number {
  return measure.slots.reduce((sum, slot) => sum + slot.durationBeats, 0);
}

export function validateMeasureMetric(
  measure: ChartMeasure,
  timeSignature: TimeSignature,
): MeasureValidationResult {
  const expectedBeats = getMeasureCapacityBeats(timeSignature);
  const actualBeats = getMeasureDurationBeats(measure);
  const deltaBeats = actualBeats - expectedBeats;

  if (Math.abs(deltaBeats) <= EPSILON) {
    return {
      status: 'ok',
      actualBeats,
      expectedBeats,
      deltaBeats: 0,
    };
  }

  return {
    status: deltaBeats < 0 ? 'underflow' : 'overflow',
    actualBeats,
    expectedBeats,
    deltaBeats,
  };
}