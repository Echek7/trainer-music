import type { NoteName, Pattern } from '../types';
import {
  type FretboardPositionNote,
  NOTE_TO_SEMITONE,
  getGuitarRootStartMidi,
  getScaleNotes,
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
  const preferFlats = FLAT_ROOTS.has(root) || root.includes('b');
  const resolvedScaleNotes = getScaleNotes(root, intervals);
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
    const scaleDegIdx = normalizedDegree - 1;
    const resolvedNoteName =
      resolvedScaleNotes[scaleDegIdx]?.note ??
      semitoneToNoteName(semitone, preferFlats);

    results.push({
      stepIndex: results.length,
      midi,
      frequencyHz: midiToFrequencyHz(midi),
      note: resolvedNoteName,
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
 * highest note on the 1st string (`boxNotes[N-1]`) and smoothly turning around back down
 * (`roundTrip`) without re-striking the 1st-string turnaround note.
 * Any remaining steps at the 6th-string bottom (or to align to the next beat) sustain/hold
 * `boxNotes[0]` continuously without repeated re-attacks.
 */
export function resolvePositionBoundPattern(
  pattern: Pattern,
  boxNotes: FretboardPositionNote[],
  roundTrip = true,
  stepsPerBeat = 1,
): ResolvedMelodicNote[] {
  const n = boxNotes.length;
  if (n === 0 || pattern.degreeSequence.length === 0) {
    return [];
  }

  const results: ResolvedMelodicNote[] = [];
  const direction = pattern.direction ?? 'ascending';
  const maxRel = Math.max(...pattern.degreeSequence);
  const minRel = Math.min(...pattern.degreeSequence);

  const pushBoxNote = (idx: number, stepUnits = 1) => {
    const bn = boxNotes[idx];
    const entry: ResolvedMelodicNote = {
      stepIndex: results.length,
      midi: bn.midi,
      frequencyHz: bn.frequencyHz,
      note: bn.note,
      scaleDegree: bn.degreeIndex + 1,
      isRoot: bn.isRoot,
      stepUnits,
    };
    results.push(entry);
    return entry;
  };

  const runBoundedCell = (anchor: number, seq: number[]) => {
    let lastInCell: ResolvedMelodicNote | null = null;
    for (const relDegree of seq) {
      const targetIdx = anchor + (relDegree - 1);
      if (targetIdx < 0 || targetIdx >= n) {
        if (lastInCell) {
          lastInCell.stepUnits += 1;
        } else {
          lastInCell = pushBoxNote(Math.min(n - 1, Math.max(0, targetIdx)));
        }
        continue;
      }
      lastInCell = pushBoxNote(targetIdx);
    }
  };

  if (!roundTrip) {
    for (let anchor = 0; anchor < n; anchor++) {
      const seq =
        direction === 'alternating' && anchor % 2 === 1
          ? [...pattern.degreeSequence].reverse()
          : pattern.degreeSequence;
      runBoundedCell(anchor, seq);
    }
    return results;
  }

  // Ascending pass: stop at the last anchor whose cell reaches top note (n - 1) without overshooting
  const maxAscAnchor = Math.max(0, n - maxRel);
  for (let anchor = 0; anchor <= maxAscAnchor; anchor++) {
    const seq =
      direction === 'alternating' && anchor % 2 === 1
        ? [...pattern.degreeSequence].reverse()
        : pattern.degreeSequence;
    runBoundedCell(anchor, seq);
  }

  // Smooth turnaround at 1st string: descend from (n - 2) downward without re-striking (n - 1)
  const descBaseSeq =
    direction === 'descending'
      ? pattern.degreeSequence
      : [...pattern.degreeSequence].reverse();
  const descSpan = Math.max(0, maxRel - minRel);
  const startDescUpper = Math.max(0, n - 2);
  const startDescAnchor = Math.max(0, startDescUpper - (maxRel - 1));

  for (let anchor = startDescAnchor; anchor >= 0; anchor--) {
    const seq =
      direction === 'alternating' && anchor % 2 === 1
        ? [...descBaseSeq].reverse()
        : descBaseSeq;

    let lastInCell: ResolvedMelodicNote | null = null;
    for (const relDegree of seq) {
      const targetIdx = anchor + (relDegree - 1);
      if (targetIdx < 0 || targetIdx >= n) {
        if (lastInCell) {
          lastInCell.stepUnits += 1;
        }
        continue;
      }
      // Avoid repeating the immediately preceding turnaround note
      if (
        results.length > 0 &&
        results[results.length - 1].midi === boxNotes[targetIdx].midi &&
        targetIdx === n - 1
      ) {
        continue;
      }
      lastInCell = pushBoxNote(targetIdx);
    }
    if (anchor === 0 && descSpan > 0 && results.length > 0) {
      const last = results[results.length - 1];
      if (last.midi !== boxNotes[0].midi) {
        pushBoxNote(0);
      }
    }
  }

  // Hold the 6th-string root/bottom note continuously until the next beat boundary
  if (stepsPerBeat > 1 && results.length > 0) {
    const totalUnits = results.reduce((sum, r) => sum + r.stepUnits, 0);
    const rem = totalUnits % stepsPerBeat;
    if (rem !== 0) {
      results[results.length - 1].stepUnits += stepsPerBeat - rem;
    }
  }

  return results;
}

export type CustomPatternMode = 'continuous' | 'per_string';

/**
 * Resolves a Pattern per-string within an ordered Guitar position/box (`boxNotes`):
 * resets and applies the pattern cell inside each string's notes as it moves
 * from the 6th string up to the 1st string and back down (`roundTrip`).
 * Any out-of-string steps tie onto the last valid note on that string.
 */
export function resolvePerStringPositionPattern(
  pattern: Pattern,
  boxNotes: FretboardPositionNote[],
  roundTrip = true,
  stepsPerBeat = 1,
): ResolvedMelodicNote[] {
  if (boxNotes.length === 0 || pattern.degreeSequence.length === 0) {
    return [];
  }

  // Group boxNotes by stringIndex (0 = 6th string .. 5 = 1st string)
  const byString = new Map<number, FretboardPositionNote[]>();
  for (const note of boxNotes) {
    const list = byString.get(note.stringIndex);
    if (list) {
      list.push(note);
    } else {
      byString.set(note.stringIndex, [note]);
    }
  }

  const activeStrings = Array.from(byString.keys()).sort((a, b) => a - b);
  const results: ResolvedMelodicNote[] = [];
  const direction = pattern.direction ?? 'ascending';

  const runStringCell = (
    stringNotes: FretboardPositionNote[],
    seq: number[],
    isDescendingPass: boolean,
  ) => {
    const k = stringNotes.length;
    if (k === 0) return;

    let lastInCell: ResolvedMelodicNote | null = null;
    for (const relDegree of seq) {
      const clampedOffset = relDegree - 1;
      const idx = isDescendingPass ? k - 1 - clampedOffset : clampedOffset;

      if (idx < 0 || idx >= k) {
        if (lastInCell) {
          lastInCell.stepUnits += 1;
        }
        continue;
      }

      const bn = stringNotes[idx];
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
  activeStrings.forEach((strIdx, orderIdx) => {
    const stringNotes = byString.get(strIdx) ?? [];
    const seq =
      direction === 'alternating' && orderIdx % 2 === 1
        ? [...pattern.degreeSequence].reverse()
        : pattern.degreeSequence;
    runStringCell(stringNotes, seq, direction === 'descending');
  });

  // Descending return pass: 1st string -> 6th string
  if (roundTrip) {
    const descStrings = [...activeStrings].reverse();
    descStrings.forEach((strIdx, orderIdx) => {
      const stringNotes = byString.get(strIdx) ?? [];
      const seq =
        direction === 'alternating' && orderIdx % 2 === 1
          ? [...pattern.degreeSequence].reverse()
          : pattern.degreeSequence;
      runStringCell(stringNotes, seq, direction !== 'descending');
    });
  }

  // Hold the final 6th-string note continuously until the next beat boundary
  if (stepsPerBeat > 1 && results.length > 0) {
    const totalUnits = results.reduce((sum, r) => sum + r.stepUnits, 0);
    const rem = totalUnits % stepsPerBeat;
    if (rem !== 0) {
      results[results.length - 1].stepUnits += stepsPerBeat - rem;
    }
  }

  return results;
}
