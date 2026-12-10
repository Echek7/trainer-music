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
  quarter_rest: {
    figure: 'quarter_rest',
    label: 'Quarter Rest',
    shortLabel: 'R1/4',
    durationBeats: 1,
    isRest: true,
  },
  eighth_rest: {
    figure: 'eighth_rest',
    label: 'Eighth Rest',
    shortLabel: 'R1/8',
    durationBeats: 0.5,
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

const ev = makeRhythmEvent;

/**
 * Curated Phase 1 rhythm exercises across 2/4, 3/4, 4/4, and 6/8
 * for Level 1 (Beginner), Level 2 (Intermediate), and Level 3 (Advanced).
 */
export const RHYTHM_PRESETS: RhythmPattern[] = [
  // ==================== 2/4 ====================
  // Level 1 (Beginner): Quarter notes & quarter rests
  {
    id: '2-4-l1-pulse',
    name: 'Steady Quarters',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'beginner',
    events: [ev('quarter', true), ev('quarter'), ev('quarter', true), ev('quarter')],
  },
  {
    id: '2-4-l1-rests',
    name: 'Downbeat & Rest',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'beginner',
    events: [ev('quarter', true), ev('quarter_rest'), ev('quarter', true), ev('quarter')],
  },

  // Level 2 (Intermediate): Eighth notes & eighth rests
  {
    id: '2-4-l2-eighths',
    name: 'Running Eighths',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth'),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth'),
      ev('quarter'),
    ],
  },
  {
    id: '2-4-l2-offbeat',
    name: 'Eighth Rest Bounce',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('eighth', true),
      ev('eighth_rest'),
      ev('eighth'),
      ev('eighth'),
      ev('quarter', true),
      ev('eighth_rest'),
      ev('eighth'),
    ],
  },

  // Level 3 (Advanced): Sixteenths, dotted figures & syncopation
  {
    id: '2-4-l3-sixteenths',
    name: 'Sixteenth Drive',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('sixteenth', true),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('quarter'),
      ev('dotted_eighth', true),
      ev('sixteenth'),
      ev('quarter'),
    ],
  },
  {
    id: '2-4-l3-syncopated',
    name: 'Dotted Syncopation',
    timeSignature: '2/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('dotted_quarter', true),
      ev('eighth'),
      ev('eighth', true),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('eighth_rest'),
      ev('eighth'),
    ],
  },

  // ==================== 3/4 ====================
  // Level 1 (Beginner)
  {
    id: '3-4-l1-waltz',
    name: 'Waltz Pulse',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter'),
      ev('quarter'),
      ev('quarter', true),
      ev('quarter'),
      ev('quarter_rest'),
    ],
  },
  {
    id: '3-4-l1-space',
    name: 'Beat 2 Rests',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter_rest'),
      ev('quarter'),
      ev('quarter', true),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  },

  // Level 2 (Intermediate)
  {
    id: '3-4-l2-lilt',
    name: 'Waltz Eighth Lilt',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth'),
      ev('eighth'),
      ev('quarter'),
      ev('eighth', true),
      ev('eighth'),
      ev('quarter'),
      ev('quarter_rest'),
    ],
  },
  {
    id: '3-4-l2-pickup',
    name: 'Eighth Rest Groove',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth_rest'),
      ev('eighth'),
      ev('quarter'),
      ev('eighth', true),
      ev('eighth'),
      ev('eighth_rest'),
      ev('eighth'),
      ev('quarter'),
    ],
  },

  // Level 3 (Advanced)
  {
    id: '3-4-l3-dotted',
    name: 'Dotted Waltz Flow',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('dotted_quarter', true),
      ev('eighth'),
      ev('quarter'),
      ev('quarter', true),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('eighth'),
      ev('quarter'),
    ],
  },
  {
    id: '3-4-l3-mixed',
    name: 'Cross-Beat Sixteenths',
    timeSignature: '3/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('eighth', true),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('dotted_quarter'),
      ev('eighth'),
      ev('dotted_eighth', true),
      ev('sixteenth'),
      ev('quarter'),
      ev('quarter_rest'),
    ],
  },

  // ==================== 4/4 ====================
  // Level 1 (Beginner)
  {
    id: '4-4-l1-quarters',
    name: 'Four on the Floor',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter'),
      ev('quarter'),
      ev('quarter'),
      ev('quarter', true),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  },
  {
    id: '4-4-l1-call-response',
    name: 'Call & Response',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter_rest'),
      ev('quarter', true),
      ev('quarter_rest'),
      ev('quarter'),
      ev('quarter'),
    ],
  },

  // Level 2 (Intermediate)
  {
    id: '4-4-l2-backbeat',
    name: 'Eighth-Note Backbeat',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth'),
      ev('eighth'),
      ev('quarter'),
      ev('eighth'),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth'),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  },
  {
    id: '4-4-l2-offbeats',
    name: 'Off-Beat Ants',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth_rest'),
      ev('eighth'),
      ev('quarter'),
      ev('eighth_rest'),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth'),
      ev('eighth_rest'),
      ev('eighth'),
      ev('quarter'),
      ev('quarter_rest'),
    ],
  },

  // Level 3 (Advanced)
  {
    id: '4-4-l3-funk',
    name: '16th-Note Funk',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('sixteenth', true),
      ev('sixteenth'),
      ev('eighth'),
      ev('eighth_rest'),
      ev('eighth'),
      ev('dotted_quarter'),
      ev('eighth'),
      ev('dotted_eighth', true),
      ev('sixteenth'),
      ev('quarter'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('eighth'),
      ev('quarter_rest'),
    ],
  },
  {
    id: '4-4-l3-tresillo',
    name: 'Tresillo & Dotted Groove',
    timeSignature: '4/4',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('dotted_quarter', true),
      ev('dotted_quarter'),
      ev('quarter'),
      ev('eighth', true),
      ev('quarter'),
      ev('eighth'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('eighth'),
      ev('quarter_rest'),
    ],
  },

  // ==================== 6/8 ====================
  // Level 1 (Beginner): Quarter notes & quarter rests (3.0 quarter-note beats/bar)
  {
    id: '6-8-l1-quarters',
    name: '6/8 Quarter Pulse',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter'),
      ev('quarter'),
      ev('quarter', true),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  },
  {
    id: '6-8-l1-breath',
    name: 'Open 6/8 Space',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'beginner',
    events: [
      ev('quarter', true),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter', true),
      ev('quarter'),
      ev('quarter'),
    ],
  },

  // Level 2 (Intermediate): Eighth notes & eighth rests in compound 3+3 grouping
  {
    id: '6-8-l2-compound',
    name: 'Compound 6/8 Feel',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('eighth', true),
      ev('eighth'),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth'),
      ev('eighth'),
      ev('quarter', true),
      ev('eighth'),
      ev('quarter'),
      ev('eighth_rest'),
    ],
  },
  {
    id: '6-8-l2-skip',
    name: 'Siciliana Skip',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'intermediate',
    events: [
      ev('quarter', true),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth_rest'),
      ev('eighth'),
      ev('eighth', true),
      ev('eighth'),
      ev('eighth_rest'),
      ev('quarter'),
      ev('eighth'),
    ],
  },

  // Level 3 (Advanced): Dotted quarters, sixteenths & compound syncopation
  {
    id: '6-8-l3-dotted-swing',
    name: 'Dotted 6/8 Roll',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('dotted_quarter', true),
      ev('eighth'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('eighth'),
      ev('dotted_eighth', true),
      ev('sixteenth'),
      ev('eighth'),
      ev('dotted_quarter'),
    ],
  },
  {
    id: '6-8-l3-hemiola',
    name: '6/8 Syncopated Drive',
    timeSignature: '6/8',
    bars: 2,
    difficulty: 'advanced',
    events: [
      ev('eighth', true),
      ev('quarter'),
      ev('quarter'),
      ev('eighth'),
      ev('sixteenth', true),
      ev('sixteenth'),
      ev('eighth'),
      ev('eighth_rest'),
      ev('dotted_quarter'),
    ],
  },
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
