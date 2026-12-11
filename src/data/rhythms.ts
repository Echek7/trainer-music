import type {
  RhythmEvent,
  RhythmFigure,
  RhythmPattern,
  TimeSignature,
} from '../types';

export interface RhythmFigureMeta {
  figure: RhythmFigure;
  label: string;
  shortLabel: string;
  durationBeats: number;
  isRest: boolean;
}

export const RHYTHM_FIGURE_CATALOG: Record<RhythmFigure, RhythmFigureMeta> = {
  whole: {
    figure: 'whole',
    label: 'Whole Note',
    shortLabel: '1',
    durationBeats: 4,
    isRest: false,
  },
  half: {
    figure: 'half',
    label: 'Half Note',
    shortLabel: '1/2',
    durationBeats: 2,
    isRest: false,
  },
  dotted_half: {
    figure: 'dotted_half',
    label: 'Dotted Half',
    shortLabel: '1/2.',
    durationBeats: 3,
    isRest: false,
  },
  quarter: {
    figure: 'quarter',
    label: 'Quarter Note',
    shortLabel: '1/4',
    durationBeats: 1,
    isRest: false,
  },
  dotted_quarter: {
    figure: 'dotted_quarter',
    label: 'Dotted Quarter',
    shortLabel: '1/4.',
    durationBeats: 1.5,
    isRest: false,
  },
  eighth: {
    figure: 'eighth',
    label: 'Eighth Note',
    shortLabel: '1/8',
    durationBeats: 0.5,
    isRest: false,
  },
  dotted_eighth: {
    figure: 'dotted_eighth',
    label: 'Dotted Eighth',
    shortLabel: '1/8.',
    durationBeats: 0.75,
    isRest: false,
  },
  sixteenth: {
    figure: 'sixteenth',
    label: 'Sixteenth Note',
    shortLabel: '1/16',
    durationBeats: 0.25,
    isRest: false,
  },
  whole_rest: {
    figure: 'whole_rest',
    label: 'Whole Rest',
    shortLabel: 'R1',
    durationBeats: 4,
    isRest: true,
  },
  half_rest: {
    figure: 'half_rest',
    label: 'Half Rest',
    shortLabel: 'R1/2',
    durationBeats: 2,
    isRest: true,
  },
  dotted_half_rest: {
    figure: 'dotted_half_rest',
    label: 'Dotted Half Rest',
    shortLabel: 'R1/2.',
    durationBeats: 3,
    isRest: true,
  },
  quarter_rest: {
    figure: 'quarter_rest',
    label: 'Quarter Rest',
    shortLabel: 'R1/4',
    durationBeats: 1,
    isRest: true,
  },
  dotted_quarter_rest: {
    figure: 'dotted_quarter_rest',
    label: 'Dotted Quarter Rest',
    shortLabel: 'R1/4.',
    durationBeats: 1.5,
    isRest: true,
  },
  eighth_rest: {
    figure: 'eighth_rest',
    label: 'Eighth Rest',
    shortLabel: 'R1/8',
    durationBeats: 0.5,
    isRest: true,
  },
  dotted_eighth_rest: {
    figure: 'dotted_eighth_rest',
    label: 'Dotted Eighth Rest',
    shortLabel: 'R1/8.',
    durationBeats: 0.75,
    isRest: true,
  },
  sixteenth_rest: {
    figure: 'sixteenth_rest',
    label: 'Sixteenth Rest',
    shortLabel: 'R1/16',
    durationBeats: 0.25,
    isRest: true,
  },
};

/** Helper to construct a RhythmEvent from a figure key. */
export function makeRhythmEvent(
  figure: RhythmFigure,
  accent = false,
): RhythmEvent {
  const meta = RHYTHM_FIGURE_CATALOG[figure];
  return {
    figure,
    durationBeats: meta.durationBeats,
    isRest: meta.isRest,
    accent,
  };
}

type ShorthandCode =
  | 'W'
  | 'H'
  | 'DH'
  | 'Q'
  | 'DQ'
  | 'E'
  | 'DE'
  | 'S'
  | 'WR'
  | 'HR'
  | 'DHR'
  | 'QR'
  | 'DQR'
  | 'ER'
  | 'DER'
  | 'SR';

const CODE_TO_FIGURE: Record<ShorthandCode, RhythmFigure> = {
  W: 'whole',
  H: 'half',
  DH: 'dotted_half',
  Q: 'quarter',
  DQ: 'dotted_quarter',
  E: 'eighth',
  DE: 'dotted_eighth',
  S: 'sixteenth',
  WR: 'whole_rest',
  HR: 'half_rest',
  DHR: 'dotted_half_rest',
  QR: 'quarter_rest',
  DQR: 'dotted_quarter_rest',
  ER: 'eighth_rest',
  DER: 'dotted_eighth_rest',
  SR: 'sixteenth_rest',
};

function ex(
  id: string,
  name: string,
  timeSignature: TimeSignature,
  difficulty: NonNullable<RhythmPattern['difficulty']>,
  ...bars: ShorthandCode[][]
): RhythmPattern {
  const events: RhythmEvent[] = [];
  for (const bar of bars) {
    bar.forEach((code, idx) => {
      const fig = CODE_TO_FIGURE[code];
      const isRest = RHYTHM_FIGURE_CATALOG[fig].isRest;
      events.push(makeRhythmEvent(fig, idx === 0 && !isRest));
    });
  }
  return {
    id,
    name,
    timeSignature,
    bars: bars.length,
    difficulty,
    events,
  };
}

/**
 * Progressive Phase 1 rhythm exercises:
 * 10 exercises per level (Levels 1–3) for each time signature (2/4, 3/4, 4/4, 6/8) = 120 total.
 * Ordered from simplest foundational pulse to richest combinations within each level.
 */
export const RHYTHM_PRESETS: RhythmPattern[] = [
  // ============================================================================
  // 2/4 — LEVEL 1 (Beginner: quarters, quarter rests, half notes)
  // ============================================================================
  ex('2-4-l1-01', 'Steady Quarters', '2/4', 'beginner', ['Q', 'Q'], ['Q', 'Q']),
  ex('2-4-l1-02', 'Half Note Anchor', '2/4', 'beginner', ['H'], ['Q', 'Q']),
  ex('2-4-l1-03', 'Rest on Beat 2', '2/4', 'beginner', ['Q', 'QR'], ['Q', 'Q']),
  ex('2-4-l1-04', 'Echo Beat 2', '2/4', 'beginner', ['Q', 'QR'], ['Q', 'QR']),
  ex('2-4-l1-05', 'Half & Breath', '2/4', 'beginner', ['H'], ['Q', 'QR']),
  ex('2-4-l1-06', 'Off-Bar Entry', '2/4', 'beginner', ['Q', 'Q'], ['QR', 'Q']),
  ex('2-4-l1-07', 'Upbeat Pickup', '2/4', 'beginner', ['QR', 'Q'], ['Q', 'Q']),
  ex('2-4-l1-08', 'Call & Space', '2/4', 'beginner', ['Q', 'QR'], ['QR', 'Q']),
  ex('2-4-l1-09', 'Sparse Downbeats', '2/4', 'beginner', ['QR', 'Q'], ['QR', 'Q']),
  ex('2-4-l1-10', 'Quarter & Half Mix', '2/4', 'beginner', ['QR', 'Q'], ['H']),

  // ============================================================================
  // 2/4 — LEVEL 2 (Intermediate: eighth notes & eighth rests)
  // ============================================================================
  ex('2-4-l2-01', 'Beat 1 Eighths', '2/4', 'intermediate', ['E', 'E', 'Q'], ['Q', 'Q']),
  ex('2-4-l2-02', 'Beat 2 Eighths', '2/4', 'intermediate', ['Q', 'E', 'E'], ['Q', 'Q']),
  ex('2-4-l2-03', 'Alternating Eighths', '2/4', 'intermediate', ['Q', 'E', 'E'], ['E', 'E', 'Q']),
  ex('2-4-l2-04', 'Running Eighths', '2/4', 'intermediate', ['E', 'E', 'E', 'E'], ['E', 'E', 'Q']),
  ex('2-4-l2-05', 'Eighths & Quarter Rest', '2/4', 'intermediate', ['E', 'E', 'QR'], ['E', 'E', 'Q']),
  ex('2-4-l2-06', 'And-of-2 Bounce', '2/4', 'intermediate', ['Q', 'ER', 'E'], ['Q', 'Q']),
  ex('2-4-l2-07', 'And-of-1 Entry', '2/4', 'intermediate', ['ER', 'E', 'Q'], ['E', 'E', 'Q']),
  ex('2-4-l2-08', 'Double Off-Beats', '2/4', 'intermediate', ['ER', 'E', 'ER', 'E'], ['Q', 'QR']),
  ex('2-4-l2-09', 'Eighth-Rest Groove', '2/4', 'intermediate', ['E', 'ER', 'E', 'E'], ['Q', 'ER', 'E']),
  ex('2-4-l2-10', 'Syncopated Eighths', '2/4', 'intermediate', ['ER', 'E', 'E', 'E'], ['E', 'ER', 'ER', 'E']),

  // ============================================================================
  // 2/4 — LEVEL 3 (Advanced: sixteenths, dotted figures & syncopations)
  // ============================================================================
  ex('2-4-l3-01', 'Single 16th Burst', '2/4', 'advanced', ['S', 'S', 'S', 'S', 'Q'], ['Q', 'Q']),
  ex('2-4-l3-02', 'Beat 2 16th Burst', '2/4', 'advanced', ['Q', 'S', 'S', 'S', 'S'], ['E', 'E', 'Q']),
  ex('2-4-l3-03', 'Dotted Quarter Push', '2/4', 'advanced', ['DQ', 'E'], ['Q', 'Q']),
  ex('2-4-l3-04', 'Dotted 8th + 16th', '2/4', 'advanced', ['DE', 'S', 'Q'], ['E', 'E', 'Q']),
  ex('2-4-l3-05', 'Gallop Cell', '2/4', 'advanced', ['E', 'S', 'S', 'Q'], ['E', 'S', 'S', 'E', 'E']),
  ex('2-4-l3-06', 'Reverse Gallop', '2/4', 'advanced', ['S', 'S', 'E', 'Q'], ['S', 'S', 'E', 'DE', 'S']),
  ex('2-4-l3-07', 'Sixteenth Drive', '2/4', 'advanced', ['S', 'S', 'S', 'S', 'Q'], ['DE', 'S', 'Q']),
  ex('2-4-l3-08', 'Dotted Syncopation', '2/4', 'advanced', ['DQ', 'E'], ['E', 'S', 'S', 'ER', 'E']),
  ex('2-4-l3-09', 'Broken 16th Pocket', '2/4', 'advanced', ['SR', 'S', 'E', 'S', 'S', 'E'], ['DE', 'S', 'ER', 'E']),
  ex('2-4-l3-10', 'Split-Beat 16ths', '2/4', 'advanced', ['S', 'E', 'S', 'S', 'S', 'E'], ['DQ', 'S', 'S']),

  // ============================================================================
  // 3/4 — LEVEL 1 (Beginner: quarters, quarter rests, half/dotted half)
  // ============================================================================
  ex('3-4-l1-01', 'Waltz Pulse', '3/4', 'beginner', ['Q', 'Q', 'Q'], ['Q', 'Q', 'Q']),
  ex('3-4-l1-02', 'Dotted Half Hold', '3/4', 'beginner', ['DH'], ['Q', 'Q', 'Q']),
  ex('3-4-l1-03', 'Waltz Breath', '3/4', 'beginner', ['Q', 'Q', 'Q'], ['Q', 'Q', 'QR']),
  ex('3-4-l1-04', 'Half + Quarter', '3/4', 'beginner', ['H', 'Q'], ['Q', 'Q', 'QR']),
  ex('3-4-l1-05', 'Beat 2 Rests', '3/4', 'beginner', ['Q', 'QR', 'Q'], ['Q', 'QR', 'Q']),
  ex('3-4-l1-06', 'Beat 3 Space', '3/4', 'beginner', ['Q', 'Q', 'QR'], ['H', 'QR']),
  ex('3-4-l1-07', 'Beat 1 Pickup', '3/4', 'beginner', ['QR', 'Q', 'Q'], ['Q', 'Q', 'Q']),
  ex('3-4-l1-08', 'Floating Beat 2', '3/4', 'beginner', ['QR', 'Q', 'QR'], ['Q', 'Q', 'Q']),
  ex('3-4-l1-09', 'Open 3/4 Call', '3/4', 'beginner', ['Q', 'QR', 'QR'], ['QR', 'Q', 'Q']),
  ex('3-4-l1-10', 'Mixed 3/4 Meter', '3/4', 'beginner', ['QR', 'H'], ['Q', 'QR', 'Q']),

  // ============================================================================
  // 3/4 — LEVEL 2 (Intermediate: eighth notes & eighth rests)
  // ============================================================================
  ex('3-4-l2-01', 'Waltz Eighth Lilt', '3/4', 'intermediate', ['Q', 'E', 'E', 'Q'], ['Q', 'Q', 'Q']),
  ex('3-4-l2-02', 'Downbeat Eighths', '3/4', 'intermediate', ['E', 'E', 'Q', 'Q'], ['Q', 'E', 'E', 'QR']),
  ex('3-4-l2-03', 'Two-Beat Eighths', '3/4', 'intermediate', ['E', 'E', 'E', 'E', 'Q'], ['Q', 'Q', 'QR']),
  ex('3-4-l2-04', 'Flowing Three-Four', '3/4', 'intermediate', ['E', 'E', 'E', 'E', 'Q'], ['Q', 'E', 'E', 'E', 'E']),
  ex('3-4-l2-05', 'And-of-3 Lift', '3/4', 'intermediate', ['Q', 'Q', 'ER', 'E'], ['Q', 'E', 'E', 'Q']),
  ex('3-4-l2-06', 'Eighth Rest Groove', '3/4', 'intermediate', ['Q', 'ER', 'E', 'Q'], ['E', 'E', 'ER', 'E', 'Q']),
  ex('3-4-l2-07', 'Off-Beat Waltz', '3/4', 'intermediate', ['ER', 'E', 'Q', 'Q'], ['Q', 'ER', 'E', 'ER', 'E']),
  ex('3-4-l2-08', 'Half & Eighths', '3/4', 'intermediate', ['H', 'ER', 'E'], ['E', 'E', 'ER', 'E', 'QR']),
  ex('3-4-l2-09', 'Broken 3/4 Eighths', '3/4', 'intermediate', ['E', 'ER', 'E', 'ER', 'Q'], ['Q', 'E', 'E', 'ER', 'E']),
  ex('3-4-l2-10', 'Syncopated 3/4', '3/4', 'intermediate', ['ER', 'E', 'ER', 'E', 'Q'], ['E', 'Q', 'E', 'ER', 'E']),

  // ============================================================================
  // 3/4 — LEVEL 3 (Advanced: sixteenths, dotted figures & syncopations)
  // ============================================================================
  ex('3-4-l3-01', 'Dotted Waltz Flow', '3/4', 'advanced', ['DQ', 'E', 'Q'], ['Q', 'E', 'E', 'Q']),
  ex('3-4-l3-02', '3/4 16th Accent', '3/4', 'advanced', ['S', 'S', 'S', 'S', 'Q', 'Q'], ['Q', 'E', 'E', 'Q']),
  ex('3-4-l3-03', 'Dotted 8th Waltz', '3/4', 'advanced', ['DE', 'S', 'Q', 'Q'], ['Q', 'DE', 'S', 'QR']),
  ex('3-4-l3-04', 'Waltz Gallop', '3/4', 'advanced', ['E', 'S', 'S', 'Q', 'E', 'E'], ['DQ', 'E', 'S', 'S', 'E']),
  ex('3-4-l3-05', 'Reverse Waltz Gallop', '3/4', 'advanced', ['S', 'S', 'E', 'Q', 'Q'], ['Q', 'S', 'S', 'E', 'DE', 'S']),
  ex('3-4-l3-06', 'Cross-Beat Sixteenths', '3/4', 'advanced', ['E', 'S', 'S', 'DQ', 'E'], ['DE', 'S', 'Q', 'QR']),
  ex('3-4-l3-07', 'Double Dotted 3/4', '3/4', 'advanced', ['DQ', 'E', 'DE', 'S'], ['E', 'E', 'DQ', 'E']),
  ex('3-4-l3-08', 'Sixteenth Cascade', '3/4', 'advanced', ['S', 'S', 'S', 'S', 'E', 'E', 'Q'], ['DE', 'S', 'S', 'S', 'S', 'S', 'Q']),
  ex('3-4-l3-09', 'Broken 16th Waltz', '3/4', 'advanced', ['SR', 'S', 'E', 'Q', 'DE', 'S'], ['E', 'S', 'S', 'ER', 'E', 'Q']),
  ex('3-4-l3-10', '3/4 Poly-Syncopation', '3/4', 'advanced', ['S', 'E', 'S', 'DQ', 'S', 'S'], ['ER', 'E', 'S', 'E', 'S', 'Q']),

  // ============================================================================
  // 4/4 — LEVEL 1 (Beginner: quarters, quarter rests, half/whole notes)
  // ============================================================================
  ex('4-4-l1-01', 'Four on the Floor', '4/4', 'beginner', ['Q', 'Q', 'Q', 'Q'], ['Q', 'Q', 'Q', 'Q']),
  ex('4-4-l1-02', 'Half Note Anchor', '4/4', 'beginner', ['H', 'Q', 'Q'], ['Q', 'Q', 'H']),
  ex('4-4-l1-03', 'Beat 4 Rest', '4/4', 'beginner', ['Q', 'Q', 'Q', 'QR'], ['Q', 'Q', 'Q', 'Q']),
  ex('4-4-l1-04', 'Call & Response', '4/4', 'beginner', ['Q', 'Q', 'QR', 'QR'], ['Q', 'QR', 'Q', 'Q']),
  ex('4-4-l1-05', 'Backbeat Breathing', '4/4', 'beginner', ['Q', 'QR', 'Q', 'QR'], ['Q', 'Q', 'QR', 'Q']),
  ex('4-4-l1-06', 'Backbeat Only', '4/4', 'beginner', ['QR', 'Q', 'QR', 'Q'], ['QR', 'Q', 'QR', 'Q']),
  ex('4-4-l1-07', 'Whole & Quarters', '4/4', 'beginner', ['W'], ['Q', 'QR', 'Q', 'Q']),
  ex('4-4-l1-08', 'Beat 1 Pickup', '4/4', 'beginner', ['QR', 'Q', 'Q', 'Q'], ['Q', 'Q', 'QR', 'Q']),
  ex('4-4-l1-09', 'Half Rest Space', '4/4', 'beginner', ['H', 'HR'], ['QR', 'Q', 'H']),
  ex('4-4-l1-10', 'Sparse Groove', '4/4', 'beginner', ['QR', 'Q', 'QR', 'Q'], ['Q', 'QR', 'QR', 'Q']),

  // ============================================================================
  // 4/4 — LEVEL 2 (Intermediate: eighth notes & eighth rests)
  // ============================================================================
  ex('4-4-l2-01', 'Beat 2 Eighths', '4/4', 'intermediate', ['Q', 'E', 'E', 'Q', 'Q'], ['Q', 'Q', 'Q', 'Q']),
  ex('4-4-l2-02', 'Eighth-Note Backbeat', '4/4', 'intermediate', ['Q', 'E', 'E', 'Q', 'E', 'E'], ['E', 'E', 'Q', 'QR', 'Q']),
  ex('4-4-l2-03', 'Driving Eighths', '4/4', 'intermediate', ['E', 'E', 'E', 'E', 'Q', 'Q'], ['Q', 'E', 'E', 'E', 'E', 'QR']),
  ex('4-4-l2-04', 'All-Eighths Pulse', '4/4', 'intermediate', ['E', 'E', 'E', 'E', 'E', 'E', 'E', 'E'], ['Q', 'E', 'E', 'Q', 'QR']),
  ex('4-4-l2-05', 'And-of-2 Push', '4/4', 'intermediate', ['Q', 'ER', 'E', 'Q', 'Q'], ['Q', 'ER', 'E', 'Q', 'QR']),
  ex('4-4-l2-06', 'Off-Beat Ants', '4/4', 'intermediate', ['Q', 'ER', 'E', 'Q', 'ER', 'E'], ['E', 'E', 'ER', 'E', 'Q', 'QR']),
  ex('4-4-l2-07', 'Upbeat Entry', '4/4', 'intermediate', ['ER', 'E', 'Q', 'E', 'E', 'Q'], ['Q', 'ER', 'E', 'E', 'E', 'QR']),
  ex('4-4-l2-08', 'Syncopated Quarter', '4/4', 'intermediate', ['E', 'Q', 'E', 'Q', 'Q'], ['Q', 'E', 'Q', 'E', 'QR']),
  ex('4-4-l2-09', 'Charleston Eighths', '4/4', 'intermediate', ['Q', 'ER', 'E', 'HR'], ['ER', 'E', 'Q', 'E', 'E', 'Q']),
  ex('4-4-l2-10', 'Upbeat Grid', '4/4', 'intermediate', ['ER', 'E', 'ER', 'E', 'Q', 'ER', 'E'], ['E', 'ER', 'ER', 'E', 'ER', 'E', 'Q']),

  // ============================================================================
  // 4/4 — LEVEL 3 (Advanced: sixteenths, dotted figures & syncopations)
  // ============================================================================
  ex('4-4-l3-01', 'Beat 1 16ths', '4/4', 'advanced', ['S', 'S', 'S', 'S', 'Q', 'Q', 'Q'], ['Q', 'E', 'E', 'Q', 'QR']),
  ex('4-4-l3-02', 'Dotted Quarter Push', '4/4', 'advanced', ['DQ', 'E', 'Q', 'Q'], ['Q', 'DQ', 'E', 'QR']),
  ex('4-4-l3-03', 'Tresillo & Dotted Groove', '4/4', 'advanced', ['DQ', 'DQ', 'Q'], ['E', 'Q', 'E', 'S', 'S', 'E', 'QR']),
  ex('4-4-l3-04', 'Dotted 8th March', '4/4', 'advanced', ['DE', 'S', 'Q', 'DE', 'S', 'Q'], ['E', 'E', 'DE', 'S', 'Q', 'QR']),
  ex('4-4-l3-05', 'Gallop & Backbeat', '4/4', 'advanced', ['E', 'S', 'S', 'Q', 'E', 'S', 'S', 'Q'], ['S', 'S', 'E', 'Q', 'DE', 'S', 'QR']),
  ex('4-4-l3-06', '16th-Note Funk', '4/4', 'advanced', ['S', 'S', 'E', 'ER', 'E', 'DQ', 'E'], ['DE', 'S', 'Q', 'S', 'S', 'E', 'QR']),
  ex('4-4-l3-07', 'Linear 16th Pocket', '4/4', 'advanced', ['S', 'S', 'S', 'S', 'E', 'ER', 'Q', 'E', 'E'], ['DE', 'S', 'E', 'S', 'S', 'Q', 'QR']),
  ex('4-4-l3-08', 'Broken 16th Upbeats', '4/4', 'advanced', ['SR', 'S', 'E', 'Q', 'SR', 'S', 'E', 'Q'], ['E', 'S', 'S', 'ER', 'E', 'DE', 'S', 'QR']),
  ex('4-4-l3-09', 'Double Syncopation', '4/4', 'advanced', ['S', 'E', 'S', 'Q', 'S', 'E', 'S', 'Q'], ['DQ', 'S', 'S', 'ER', 'E', 'QR']),
  ex('4-4-l3-10', 'Fusion 16th Grid', '4/4', 'advanced', ['S', 'S', 'E', 'S', 'E', 'S', 'DQ', 'E'], ['ER', 'S', 'S', 'DE', 'S', 'S', 'S', 'E', 'QR']),

  // ============================================================================
  // 6/8 — LEVEL 1 (Beginner: dotted quarters, quarters & quarter rests)
  // ============================================================================
  ex('6-8-l1-01', 'Compound Dotted Pulse', '6/8', 'beginner', ['DQ', 'DQ'], ['DQ', 'DQ']),
  ex('6-8-l1-02', '6/8 Quarter Pulse', '6/8', 'beginner', ['Q', 'Q', 'Q'], ['Q', 'Q', 'Q']),
  ex('6-8-l1-03', 'Dotted & Quarters', '6/8', 'beginner', ['DQ', 'DQ'], ['Q', 'Q', 'Q']),
  ex('6-8-l1-04', 'Open 6/8 Space', '6/8', 'beginner', ['Q', 'Q', 'QR'], ['DQ', 'DQ']),
  ex('6-8-l1-05', 'Rest on Beat 2', '6/8', 'beginner', ['Q', 'QR', 'Q'], ['Q', 'QR', 'Q']),
  ex('6-8-l1-06', 'Quarter Rest & Dotted', '6/8', 'beginner', ['DQ', 'Q', 'ER'], ['Q', 'QR', 'Q']),
  ex('6-8-l1-07', '6/8 Pickup Quarter', '6/8', 'beginner', ['QR', 'Q', 'Q'], ['DQ', 'DQ']),
  ex('6-8-l1-08', 'Half + Quarter 6/8', '6/8', 'beginner', ['H', 'Q'], ['Q', 'Q', 'QR']),
  ex('6-8-l1-09', 'Sparse 6/8 Call', '6/8', 'beginner', ['QR', 'Q', 'QR'], ['Q', 'Q', 'Q']),
  ex('6-8-l1-10', 'Mixed Beginner 6/8', '6/8', 'beginner', ['H', 'QR'], ['Q', 'Q', 'QR']),

  // ============================================================================
  // 6/8 — LEVEL 2 (Intermediate: eighth-note triplets & compound rests)
  // ============================================================================
  ex('6-8-l2-01', 'Compound 6/8 Feel', '6/8', 'intermediate', ['E', 'E', 'E', 'E', 'E', 'E'], ['DQ', 'DQ']),
  ex('6-8-l2-02', 'Lilt: Quarter + Eighth', '6/8', 'intermediate', ['Q', 'E', 'Q', 'E'], ['E', 'E', 'E', 'DQ']),
  ex('6-8-l2-03', 'Rolling Compound', '6/8', 'intermediate', ['E', 'E', 'E', 'Q', 'E'], ['DQ', 'E', 'E', 'E']),
  ex('6-8-l2-04', 'Reverse Lilt', '6/8', 'intermediate', ['E', 'Q', 'E', 'Q'], ['E', 'E', 'E', 'Q', 'E']),
  ex('6-8-l2-05', 'Compound Rest End', '6/8', 'intermediate', ['E', 'E', 'E', 'Q', 'ER'], ['Q', 'E', 'Q', 'ER']),
  ex('6-8-l2-06', 'Siciliana Skip', '6/8', 'intermediate', ['Q', 'E', 'E', 'ER', 'E'], ['E', 'E', 'ER', 'Q', 'E']),
  ex('6-8-l2-07', '6/8 Upbeat Entry', '6/8', 'intermediate', ['ER', 'E', 'E', 'Q', 'E'], ['E', 'E', 'E', 'ER', 'E', 'E']),
  ex('6-8-l2-08', 'Broken Compound', '6/8', 'intermediate', ['E', 'ER', 'E', 'E', 'ER', 'E'], ['Q', 'E', 'E', 'E', 'ER']),
  ex('6-8-l2-09', 'Cross-3/4 Feel', '6/8', 'intermediate', ['Q', 'Q', 'E', 'E'], ['E', 'E', 'Q', 'Q']),
  ex('6-8-l2-10', 'Syncopated 6/8 Eighths', '6/8', 'intermediate', ['ER', 'E', 'Q', 'ER', 'E'], ['E', 'Q', 'E', 'E', 'ER']),

  // ============================================================================
  // 6/8 — LEVEL 3 (Advanced: sixteenths, dotted 8ths & compound syncopation)
  // ============================================================================
  ex('6-8-l3-01', '6/8 16th Pickup', '6/8', 'advanced', ['E', 'E', 'S', 'S', 'DQ'], ['E', 'E', 'E', 'Q', 'E']),
  ex('6-8-l3-02', 'Dotted 8th Lilt', '6/8', 'advanced', ['DE', 'S', 'E', 'DQ'], ['DE', 'S', 'E', 'Q', 'E']),
  ex('6-8-l3-03', 'Dotted 6/8 Roll', '6/8', 'advanced', ['DQ', 'E', 'S', 'S', 'E'], ['DE', 'S', 'E', 'DQ']),
  ex('6-8-l3-04', 'Compound Gallop', '6/8', 'advanced', ['E', 'S', 'S', 'E', 'E', 'S', 'S', 'E'], ['Q', 'S', 'S', 'DQ']),
  ex('6-8-l3-05', '6/8 Syncopated Drive', '6/8', 'advanced', ['E', 'Q', 'Q', 'E'], ['S', 'S', 'E', 'ER', 'DQ']),
  ex('6-8-l3-06', 'Compound 16th Flurry', '6/8', 'advanced', ['S', 'S', 'S', 'S', 'E', 'Q', 'E'], ['E', 'S', 'S', 'E', 'DE', 'S', 'E']),
  ex('6-8-l3-07', 'Hemiola & Sixteenths', '6/8', 'advanced', ['Q', 'S', 'S', 'E', 'Q'], ['DE', 'S', 'DE', 'S', 'Q']),
  ex('6-8-l3-08', 'Broken 16th 6/8', '6/8', 'advanced', ['SR', 'S', 'E', 'E', 'DQ'], ['E', 'SR', 'S', 'E', 'DE', 'S', 'E']),
  ex('6-8-l3-09', 'Double Dotted 6/8', '6/8', 'advanced', ['DE', 'S', 'S', 'S', 'DE', 'S', 'E'], ['DQ', 'S', 'E', 'S', 'E']),
  ex('6-8-l3-10', '6/8 Poly-Subdivision', '6/8', 'advanced', ['S', 'E', 'S', 'E', 'S', 'S', 'E', 'E'], ['ER', 'S', 'S', 'E', 'DE', 'S', 'E']),
];

export type DifficultyLevel = 1 | 2 | 3;

export const DIFFICULTY_LEVEL_MAP: Record<
  DifficultyLevel,
  NonNullable<RhythmPattern['difficulty']>
> = {
  1: 'beginner',
  2: 'intermediate',
  3: 'advanced',
};

export function getPresetsFor(
  timeSignature: TimeSignature,
  level: DifficultyLevel,
): RhythmPattern[] {
  const difficulty = DIFFICULTY_LEVEL_MAP[level];
  return RHYTHM_PRESETS.filter(
    (p) => p.timeSignature === timeSignature && p.difficulty === difficulty,
  );
}