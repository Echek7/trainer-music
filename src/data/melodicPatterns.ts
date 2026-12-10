import type { NoteName, Pattern } from '../types';
import {
  type FretboardPositionNote,
  NOTE_TO_SEMITONE,
  getGuitarRootStartMidi,
  midiToFrequencyHz,
  semitoneToNoteName,
} from './scalesAndModes';

/**
 * Phase 2: Melodic Patterns & Interval Sequences catalog.
 * Degree sequences are 1-based relative offsets within each scale step cell.
 */
export const MELODIC_PATTERNS: Pattern[] = [
  // Scale-degree sequences
  {
    id: 'seq-1-2-3-asc',
    name: '1-2-3 Ascending',
    degreeSequence: [1, 2, 3],
    intervalJump: '2nds',
    direction: 'ascending',
    description: 'Three-note stepwise cell climbing through the scale.',
  },
  {
    id: 'seq-3-2-1-desc',
    name: '3-2-1 Descending',
    degreeSequence: [3, 2, 1],
    intervalJump: '2nds',
    direction: 'descending',
    description: 'Three-note stepwise cell descending through the scale.',
  },
  {
    id: 'seq-2-3-4-asc',
    name: '2-3-4 Shifted Cell',
    degreeSequence: [2, 3, 4],
    intervalJump: '2nds',
    direction: 'ascending',
    description: 'Upper-neighbor stepwise cell starting on the 2nd degree.',
  },
  {
    id: 'seq-1-2-3-4-asc',
    name: '1-2-3-4 Four-Note Groups',
    degreeSequence: [1, 2, 3, 4],
    intervalJump: '2nds',
    direction: 'ascending',
    description: 'Classic four-note scalar sequence (1-2-3-4, 2-3-4-5...).',
  },
  {
    id: 'seq-1-2-3-4-alt',
    name: '1-2-3-4 Alternating',
    degreeSequence: [1, 2, 3, 4],
    intervalJump: '2nds',
    direction: 'alternating',
    description: 'Alternating ascending and descending four-note cells.',
  },
  {
    id: 'seq-1-3-5-triad-asc',
    name: '1-3-5 Broken Triads (Asc)',
    degreeSequence: [1, 3, 5],
    intervalJump: '3rds',
    direction: 'ascending',
    description: 'Diatonic broken triads climbing each scale degree.',
  },
  {
    id: 'seq-5-3-1-triad-desc',
    name: '5-3-1 Broken Triads (Desc)',
    degreeSequence: [5, 3, 1],
    intervalJump: '3rds',
    direction: 'descending',
    description: 'Diatonic broken triads descending from the 5th.',
  },
  {
    id: 'seq-1-3-5-3-triad-alt',
    name: '1-3-5-3 Triad Wave',
    degreeSequence: [1, 3, 5, 3],
    intervalJump: '3rds',
    direction: 'alternating',
    description: 'Rolling triad arpeggio figure across the scale.',
  },
  {
    id: 'seq-1-3-2-4',
    name: '1-3-2-4 Interlocking 3rds',
    degreeSequence: [1, 3, 2, 4],
    intervalJump: '3rds',
    direction: 'alternating',
    description: 'Overlapping thirds creating a lyrical contour.',
  },

  // Interval jump patterns
  {
    id: 'int-2nds-asc',
    name: 'Seconds (Stepwise)',
    degreeSequence: [1, 2],
    intervalJump: '2nds',
    direction: 'ascending',
    description: 'Diatonic 2nds across 2 octaves and back.',
  },
  {
    id: 'int-3rds-asc',
    name: 'Thirds Ascending',
    degreeSequence: [1, 3],
    intervalJump: '3rds',
    direction: 'ascending',
    description: 'Diatonic 3rds (1-3, 2-4, 3-5...) across 2 octaves and back.',
  },
  {
    id: 'int-3rds-alt',
    name: 'Thirds Alternating',
    degreeSequence: [1, 3],
    intervalJump: '3rds',
    direction: 'alternating',
    description: 'Alternating ascending and descending diatonic 3rds.',
  },
  {
    id: 'int-4ths-asc',
    name: 'Fourths Ascending',
    degreeSequence: [1, 4],
    intervalJump: '4ths',
    direction: 'ascending',
    description: 'Modern quartal skips (1-4, 2-5, 3-6...).',
  },
  {
    id: 'int-5ths-asc',
    name: 'Fifths Ascending',
    degreeSequence: [1, 5],
    intervalJump: '5ths',
    direction: 'ascending',
    description: 'Open fifth intervals across 2 octaves.',
  },
  {
    id: 'int-6ths-asc',
    name: 'Sixths Ascending',
    degreeSequence: [1, 6],
    intervalJump: '6ths',
    direction: 'ascending',
    description: 'Wide diatonic sixth leaps.',
  },
  {
    id: 'int-octaves-asc',
    name: 'Octave Leaps',
    degreeSequence: [1, 8],
    direction: 'ascending',
    description: 'Octave jumps (1-8, 2-9...) anchored to the scale.',
  },
];

export interface ResolvedMelodicNote {
  stepIndex: number;
  midi: number;
  frequencyHz: number;
  note: NoteName;
  scaleDegree: number;
  isRoot: boolean;
  /** Number of subdivision steps this note sustains (1 = normal, 2+ = tied tail). */
  stepUnits: number;
}

export interface ResolvePatternOptions {
  /** Number of octaves to traverse (defaults to 2). */
  octaves?: number;
  /** When true, traverses ascending low-to-high and back down (round-trip). */
  roundTrip?: boolean;
  /** Optional explicit starting MIDI for the root; defaults to guitar-friendly 2-octave root. */
  startRootMidi?: number;
}

const FLAT_ROOTS = new Set<NoteName>(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);

/**
 * Resolves a Pattern onto any root + scale/mode interval array.
 * Supports 2-octave range and round-trip (ascending then descending) traversal.
 */
export function resolvePatternToNotes(
  pattern: Pattern,
  root: NoteName,
  intervals: number[],
  options: ResolvePatternOptions = {},
): ResolvedMelodicNote[] {
  if (intervals.length === 0 || pattern.degreeSequence.length === 0) {
    return [];
  }

  const {
    octaves = 2,
    roundTrip = true,
    startRootMidi = getGuitarRootStartMidi(root),
  } = options;

  const rootSemitone = NOTE_TO_SEMITONE[root];
  const preferFlats = FLAT_ROOTS.has(root);
  const scaleLen = intervals.length;
  const totalSteps = scaleLen * octaves;

  const getMidiForDegree = (zeroBasedDegree: number): number => {
    const octaveShift = Math.floor(zeroBasedDegree / scaleLen);
    const wrappedIdx = ((zeroBasedDegree % scaleLen) + scaleLen) % scaleLen;
    return startRootMidi + octaveShift * 12 + intervals[wrappedIdx];
  };

  const results: ResolvedMelodicNote[] = [];
  const pushDegree = (zeroBasedDegree: number) => {
    const midi = getMidiForDegree(zeroBasedDegree);
    const semitone = midi % 12;
    const normalizedDegree =
      (((zeroBasedDegree % scaleLen) + scaleLen) % scaleLen) + 1;

    results.push({
      stepIndex: results.length,
      midi,
      frequencyHz: midiToFrequencyHz(midi),
      note: semitoneToNoteName(semitone, preferFlats),
      scaleDegree: normalizedDegree,
      isRoot: semitone === rootSemitone,
      stepUnits: 1,
    });
  };

  const direction = pattern.direction ?? 'ascending';

  for (let cellIdx = 0; cellIdx < totalSteps; cellIdx++) {
    const baseSeq =
      direction === 'alternating' && cellIdx % 2 === 1
        ? [...pattern.degreeSequence].reverse()
        : pattern.degreeSequence;

    for (const relDegree of baseSeq) {
      pushDegree(cellIdx + (relDegree - 1));
    }
  }

  if (roundTrip) {
    for (let cellIdx = totalSteps - 1; cellIdx >= 0; cellIdx--) {
      const seq =
        direction === 'descending'
          ? pattern.degreeSequence
          : [...pattern.degreeSequence].reverse();

      for (const relDegree of seq) {
        pushDegree(cellIdx + (relDegree - 1));
      }
    }
  }

  return results;
}

/**
 * Resolves a Pattern strictly within an ordered Guitar position/box (`boxNotes`),
 * starting from the lowest note on the 6th string (`boxNotes[0]`), traversing to the
 * highest note on the 1st string (`boxNotes[N-1]`) and back down (`roundTrip`).
 * Never jumps out of bounds: remaining steps in a cell that would exceed the box
 * bounds are tied onto the last valid note (`stepUnits += 1`).
 */
export function resolvePositionBoundPattern(
  pattern: Pattern,
  boxNotes: FretboardPositionNote[],
  roundTrip = true,
): ResolvedMelodicNote[] {
  const n = boxNotes.length;
  if (n === 0 || pattern.degreeSequence.length === 0) {
    return [];
  }

  const results: ResolvedMelodicNote[] = [];
  const direction = pattern.direction ?? 'ascending';

  const runCell = (anchor: number, seq: number[]) => {
    let lastInCell: ResolvedMelodicNote | null = null;

    for (const relDegree of seq) {
      const targetIdx = anchor + (relDegree - 1);
      if (targetIdx < 0 || targetIdx >= n) {
        if (lastInCell) {
          lastInCell.stepUnits += 1;
        } else {
          const clamped = Math.min(n - 1, Math.max(0, targetIdx));
          const bn = boxNotes[clamped];
          lastInCell = {
            stepIndex: results.length,
            midi: bn.midi,
            frequencyHz: bn.frequencyHz,
            note: bn.note,
            scaleDegree: bn.degreeIndex + 1,
            isRoot: bn.isRoot,
            stepUnits: 1,
          };
          results.push(lastInCell);
        }
        continue;
      }

      const bn = boxNotes[targetIdx];
      lastInCell = {
        stepIndex: results.length,
        midi: bn.midi,
        frequencyHz: bn.frequencyHz,
        note: bn.note,
        scaleDegree: bn.degreeIndex + 1,
        isRoot: bn.isRoot,
        stepUnits: 1,
      };
      results.push(lastInCell);
    }
  };

  // Ascending pass: 6th string -> 1st string
  for (let anchor = 0; anchor < n; anchor++) {
    const seq =
      direction === 'alternating' && anchor % 2 === 1
        ? [...pattern.degreeSequence].reverse()
        : pattern.degreeSequence;
    runCell(anchor, seq);
  }

  // Descending return pass: 1st string -> 6th string
  if (roundTrip) {
    for (let anchor = n - 1; anchor >= 0; anchor--) {
      const seq =
        direction === 'descending'
          ? pattern.degreeSequence
          : [...pattern.degreeSequence].reverse();
      runCell(anchor, seq);
    }
  }

  return results;
}
