/** Supported time signatures for Phase 1–3 rhythm and chart playback. */
export type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8';

/** Rhythmic figure and rest values supported by the rhythm trainer. */
export type RhythmFigure =
  | 'whole'
  | 'half'
  | 'dotted_half'
  | 'quarter'
  | 'dotted_quarter'
  | 'eighth'
  | 'dotted_eighth'
  | 'sixteenth'
  | 'whole_rest'
  | 'half_rest'
  | 'dotted_half_rest'
  | 'quarter_rest'
  | 'dotted_quarter_rest'
  | 'eighth_rest'
  | 'dotted_eighth_rest'
  | 'sixteenth_rest';

/** A single rhythmic event (note or rest) within a measure or pattern. */
export interface RhythmEvent {
  /** Rhythmic figure or rest type. */
  figure: RhythmFigure;
  /** Duration measured in quarter-note beats (e.g., quarter = 1, eighth = 0.5). */
  durationBeats: number;
  /** True when the event is a rest (silence). */
  isRest: boolean;
  /** Optional accent flag for dynamic emphasis. */
  accent?: boolean;
  /** Optional tie to the next event (same pitch continuation). */
  tiedToNext?: boolean;
  /** Optional group identifier for tuplets (e.g., eighth triplet or quarter triplet). */
  tupletId?: string;
  /** Optional tuplet label displayed on the bracket (defaults to '3' when tupletId is set). */
  tupletLabel?: string;
}

/** A complete rhythm pattern used in Phase 1 exercises and playback. */
export interface RhythmPattern {
  id: string;
  name: string;
  timeSignature: TimeSignature;
  /** Number of bars/measures covered by this pattern. */
  bars: number;
  events: RhythmEvent[];
  /** Optional difficulty tier for progressive practice. */
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  tags?: string[];
}