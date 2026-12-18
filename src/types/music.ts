import type { TimeSignature } from './rhythm';

/** Pitch class names using sharps/flats as canonical labels, including diatonic enharmonics. */
export type NoteName =
  | 'C'
  | 'C#'
  | 'Db'
  | 'D'
  | 'D#'
  | 'Eb'
  | 'E'
  | 'F'
  | 'F#'
  | 'Gb'
  | 'G'
  | 'G#'
  | 'Ab'
  | 'A'
  | 'A#'
  | 'Bb'
  | 'B'
  | 'Cb'
  | 'Fb'
  | 'B#'
  | 'E#'
  | 'C##'
  | 'D##'
  | 'E##'
  | 'F##'
  | 'G##'
  | 'A##'
  | 'B##'
  | 'Cbb'
  | 'Dbb'
  | 'Ebb'
  | 'Fbb'
  | 'Gbb'
  | 'Abb'
  | 'Bbb';

/** Supported melodic interval jump categories for pattern practice. */
export type IntervalJump = '2nds' | '3rds' | '4ths' | '5ths' | '6ths';

/** Scale definition using semitone offsets from the root (0 = root). */
export interface Scale {
  id: string;
  name: string;
  /** Semitone intervals relative to root, e.g. [0, 2, 4, 5, 7, 9, 11]. */
  intervals: number[];
  /** Optional degree formula labels, e.g. ['1', '2', '3', '4', '5', '6', '7']. */
  degreeLabels?: string[];
  category?: 'major' | 'minor' | 'pentatonic' | 'symmetric' | 'exotic';
}

/** Mode derived from a parent scale at a specific degree offset. */
export interface Mode {
  id: string;
  name: string;
  parentScaleId: string;
  /** 1-based degree index within the parent scale. */
  degree: number;
  /** Semitone intervals relative to the mode's own tonic. */
  intervals: number[];
  /** Degree formula labels, e.g. ['1', '2', 'b3', '4', '5', '6', 'b7']. */
  degreeLabels?: string[];
  characteristicNote?: string;
}

/**
 * Melodic pattern supporting relative scale-degree sequences
 * (e.g. [1, 2, 3], [2, 3, 4], [1, 2, 3, 4]) and interval jumps.
 */
export interface Pattern {
  id: string;
  name: string;
  /** 1-based scale-degree offsets per cell, e.g. [1, 2, 3] or [1, 3, 5]. */
  degreeSequence: number[];
  /** Optional interval-jump classification (e.g. '3rds', '4ths'). */
  intervalJump?: IntervalJump;
  direction?: 'ascending' | 'descending' | 'alternating';
  description?: string;
}

/** Chord definition with quality, symbol, and semitone structure. */
export interface Chord {
  id: string;
  root: NoteName;
  quality: string;
  /** Display symbol, e.g. 'Dm7', 'G7alt', 'Cmaj7'. */
  symbol: string;
  /** Semitone intervals from root, e.g. [0, 3, 7, 10] for m7. */
  intervals: number[];
  tensions?: string[];
}

/** Harmonic suggestion for improvising over a chord or progression. */
export interface HarmonicOption {
  id: string;
  label: string;
  kind: 'scale_mode' | 'shifted_pentatonic' | 'superimposed_triad' | 'arpeggio';
  /** Target root for the suggested device (e.g. shifted pentatonic root). */
  root?: NoteName;
  /** Reference to a Scale or Mode id when applicable. */
  scaleOrModeId?: string;
  /** Semitone offsets if representing a custom triad/arpeggio shape. */
  intervals?: number[];
  /** Brief musical rationale (e.g. "Minor pentatonic a major 3rd up for maj7#11"). */
  notes?: string;
}

/** Whether a chart slot sounds a chord or a rest (`N.C.`). */
export type ChartSlotKind = 'chord' | 'rest';

/** Metric validation state for a single measure in the builder. */
export type MeasureMetricStatus = 'ok' | 'underflow' | 'overflow';

/** A chord or rest slot positioned inside a chart measure. */
export interface ChartChordSlot {
  chord: Chord;
  /** Duration in quarter-note beats within the measure. */
  durationBeats: number;
  /** Optional harmonic options curated for this chord context. */
  harmonicOptions?: HarmonicOption[];
  /** Explicit slot kind; defaults to `'chord'` when omitted. */
  kind?: ChartSlotKind;
  /** Convenience flag for `N.C.` / silent slots. */
  isRest?: boolean;
}

/** Single measure in a chord chart. */
export interface ChartMeasure {
  measureNumber: number;
  slots: ChartChordSlot[];
  /** Opening repeat barline (`|:`). */
  repeatStart?: boolean;
  /** Closing repeat barline (`:|`). */
  repeatEnd?: boolean;
  /** First or second ending bracket (`1.` / `2.`). */
  volta?: 1 | 2;
  /** Section marker (`A`, `B`, `C`, turnaround, etc.). */
  sectionLabel?: string;
  /** Repeat-previous-measure sign (`%`). */
  isRepeatMeasure?: boolean;
}

/** Full chord progression chart for Phase 3 harmonic training. */
export interface Chart {
  id: string;
  title: string;
  composer?: string;
  key: NoteName;
  timeSignature: TimeSignature;
  defaultBpm: number;
  measures: ChartMeasure[];
}