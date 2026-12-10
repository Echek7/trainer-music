import type { Mode, NoteName, Scale } from '../types';

/** Canonical 12 chromatic pitch classes for root selection. */
export const ROOT_NOTES: NoteName[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
];

/** Maps every NoteName (sharps and flats) to its semitone index (0 = C .. 11 = B). */
export const NOTE_TO_SEMITONE: Record<NoteName, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

const SHARP_NAMES: NoteName[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

const FLAT_NAMES: NoteName[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
];

const FLAT_ROOTS = new Set<NoteName>(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);

/**
 * Phase 2: Core Scales catalog.
 */
export const SCALES: Scale[] = [
  {
    id: 'major',
    name: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeLabels: ['1', '2', '3', '4', '5', '6', '7'],
    category: 'major',
  },
  {
    id: 'natural_minor',
    name: 'Natural Minor (Aeolian)',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeLabels: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    category: 'minor',
  },
  {
    id: 'harmonic_minor',
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeLabels: ['1', '2', 'b3', '4', '5', 'b6', '7'],
    category: 'minor',
  },
  {
    id: 'melodic_minor',
    name: 'Melodic Minor',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degreeLabels: ['1', '2', 'b3', '4', '5', '6', '7'],
    category: 'minor',
  },
  {
    id: 'major_pentatonic',
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degreeLabels: ['1', '2', '3', '5', '6'],
    category: 'pentatonic',
  },
  {
    id: 'minor_pentatonic',
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degreeLabels: ['1', 'b3', '4', '5', 'b7'],
    category: 'pentatonic',
  },
  {
    id: 'blues',
    name: 'Blues Scale',
    intervals: [0, 3, 5, 6, 7, 10],
    degreeLabels: ['1', 'b3', '4', 'b5', '5', 'b7'],
    category: 'pentatonic',
  },
];

/** Characteristic musical color notes for each core scale. */
export const SCALE_CHARACTERISTICS: Record<string, string> = {
  major: 'Bright major 3rd & leading-tone 7th',
  natural_minor: 'Dark b3, b6, and b7',
  harmonic_minor: 'Raised 7th leading tone & b6–7 augmented-2nd color',
  melodic_minor: 'Minor b3 with raised 6th & 7th',
  major_pentatonic: 'Open 5-note major (no 4th or 7th)',
  minor_pentatonic: '5-note minor core (1, b3, 4, 5, b7)',
  blues: '5-position minor pentatonic + b5 blue note',
};

/**
 * Phase 2: All 7 Church Modes derived from the Major scale.
 */
export const MODES: Mode[] = [
  {
    id: 'ionian',
    name: 'Ionian',
    parentScaleId: 'major',
    degree: 1,
    intervals: [0, 2, 4, 5, 7, 9, 11],
    characteristicNote: '4 / 7',
  },
  {
    id: 'dorian',
    name: 'Dorian',
    parentScaleId: 'major',
    degree: 2,
    intervals: [0, 2, 3, 5, 7, 9, 10],
    characteristicNote: '6',
  },
  {
    id: 'phrygian',
    name: 'Phrygian',
    parentScaleId: 'major',
    degree: 3,
    intervals: [0, 1, 3, 5, 7, 8, 10],
    characteristicNote: 'b2',
  },
  {
    id: 'lydian',
    name: 'Lydian',
    parentScaleId: 'major',
    degree: 4,
    intervals: [0, 2, 4, 6, 7, 9, 11],
    characteristicNote: '#4',
  },
  {
    id: 'mixolydian',
    name: 'Mixolydian',
    parentScaleId: 'major',
    degree: 5,
    intervals: [0, 2, 4, 5, 7, 9, 10],
    characteristicNote: 'b7',
  },
  {
    id: 'aeolian',
    name: 'Aeolian',
    parentScaleId: 'major',
    degree: 6,
    intervals: [0, 2, 3, 5, 7, 8, 10],
    characteristicNote: 'b6',
  },
  {
    id: 'locrian',
    name: 'Locrian',
    parentScaleId: 'major',
    degree: 7,
    intervals: [0, 1, 3, 5, 6, 8, 10],
    characteristicNote: 'b5',
  },
];

export interface ResolvedScaleNote {
  note: NoteName;
  semitone: number;
  intervalSemitones: number;
  degreeIndex: number;
  degreeLabel: string;
}

export interface FretboardPositionNote {
  /** 0 = Low E (6th string) .. 5 = High E (1st string). */
  stringIndex: number;
  fret: number;
  midi: number;
  frequencyHz: number;
  note: NoteName;
  degreeIndex: number;
  isRoot: boolean;
}

export interface GuitarPositionRange {
  position: number;
  label: string;
  minFret: number;
  maxFret: number;
}

export interface KeyboardNote {
  midi: number;
  note: NoteName;
  frequencyHz: number;
  isBlackKey: boolean;
  inScale: boolean;
  isRoot: boolean;
  degreeIndex: number | null;
}

const SEMITONE_INTERVAL_LABELS: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: 'b5',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7',
};

/** Standard 6-string guitar tuning in MIDI: E2, A2, D3, G3, B3, E4. */
export const GUITAR_STANDARD_TUNING_MIDI = [40, 45, 50, 55, 59, 64] as const;

const BLACK_KEY_SEMITONES = new Set([1, 3, 6, 8, 10]);

/** Converts a MIDI note number to frequency in Hz (A4 = 440 Hz). */
export function midiToFrequencyHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Returns the lowest guitar-range root MIDI note (E2=40 through Eb3=51) for 2-octave traversal. */
export function getGuitarRootStartMidi(root: NoteName): number {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const lowEMidi = GUITAR_STANDARD_TUNING_MIDI[0]; // 40 (E2)
  const offset = (rootSemitone - (lowEMidi % 12) + 12) % 12;
  return lowEMidi + offset;
}

/** Returns a canonical NoteName for a semitone (0–11), respecting flat/sharp key preference. */
export function semitoneToNoteName(
  semitone: number,
  preferFlats = false,
): NoteName {
  const normalized = ((semitone % 12) + 12) % 12;
  return preferFlats ? FLAT_NAMES[normalized] : SHARP_NAMES[normalized];
}

/** Computes the ordered notes and degree labels for any root + interval array. */
export function getScaleNotes(
  root: NoteName,
  intervals: number[],
  degreeLabels?: string[],
): ResolvedScaleNote[] {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const preferFlats = FLAT_ROOTS.has(root);

  return intervals.map((interval, degreeIndex) => {
    const semitone = (rootSemitone + interval) % 12;
    return {
      note: semitoneToNoteName(semitone, preferFlats),
      semitone,
      intervalSemitones: interval,
      degreeIndex,
      degreeLabel:
        degreeLabels?.[degreeIndex] ??
        SEMITONE_INTERVAL_LABELS[interval % 12] ??
        String(degreeIndex + 1),
    };
  });
}

/** Computes semitone step sizes between consecutive notes (e.g. [2, 2, 1, 2, 2, 2, 1]). */
export function getSemitoneSteps(intervals: number[]): number[] {
  const steps: number[] = [];
  for (let i = 0; i < intervals.length; i++) {
    const next = i + 1 < intervals.length ? intervals[i + 1] : 12 + intervals[0];
    steps.push(next - intervals[i]);
  }
  return steps;
}

/**
 * Generates guitar neck position metadata without CAGED labels:
 * - 7 positions (Pos 1–7) for 7-note scales and church modes
 * - 5 positions (Pos 1–5) for major/minor pentatonic and blues (including b5)
 */
export function getGuitarPositions(
  root: NoteName,
  intervals: number[],
  scaleId?: string,
): GuitarPositionRange[] {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const lowESemitone = GUITAR_STANDARD_TUNING_MIDI[0] % 12; // E = 4
  const baseRootFret = (rootSemitone - lowESemitone + 12) % 12;
  const anchorIntervals =
    scaleId === 'blues' ? [0, 3, 5, 7, 10] : intervals;

  return anchorIntervals.map((interval, idx) => {
    const startFret = (baseRootFret + interval) % 12;
    const minFret = startFret;
    const maxFret = Math.min(15, startFret + 4);
    return {
      position: idx + 1,
      label: `Pos ${idx + 1}`,
      minFret,
      maxFret,
    };
  });
}

/**
 * Computes the exact ordered notes (6th string -> 1st string, strictly ascending MIDI)
 * for a specific guitar position:
 * - Pentatonics use true 2-notes-per-string (2nps) box shapes.
 * - Blues preserves those 5 2nps pentatonic boxes and integrates the b5 blue note.
 * - 7-note scales/modes use the 4-fret position window with unison pitch duplicates removed.
 */
export function getGuitarPositionNotes(
  root: NoteName,
  intervals: number[],
  position: number,
  scaleId?: string,
): FretboardPositionNote[] {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const preferFlats = FLAT_ROOTS.has(root);
  const lowEMidi = GUITAR_STANDARD_TUNING_MIDI[0]; // 40 (E2)
  const baseRootFret = (rootSemitone - (lowEMidi % 12) + 12) % 12;

  const isPentatonic =
    scaleId === 'major_pentatonic' ||
    scaleId === 'minor_pentatonic' ||
    intervals.length === 5;
  const isBlues = scaleId === 'blues';

  if (isPentatonic || isBlues) {
    const pentIntervals = isBlues ? [0, 3, 5, 7, 10] : intervals;
    const pentSemitoneToDeg = new Map<number, number>();
    pentIntervals.forEach((iv, idx) =>
      pentSemitoneToDeg.set((rootSemitone + iv) % 12, idx),
    );

    const anchorInterval =
      pentIntervals[(position - 1) % pentIntervals.length] ?? 0;
    const startFret = (baseRootFret + anchorInterval) % 12;
    let nextMinMidi = lowEMidi + startFret;

    const pentBoxNotes: FretboardPositionNote[] = [];

    // Build exact 2-notes-per-string pentatonic skeleton from 6th string to 1st
    GUITAR_STANDARD_TUNING_MIDI.forEach((openMidi, stringIndex) => {
      let foundOnString = 0;
      for (let fret = 0; fret <= 17 && foundOnString < 2; fret++) {
        const midi = openMidi + fret;
        if (midi < nextMinMidi) continue;
        const semitone = midi % 12;
        const degIdx = pentSemitoneToDeg.get(semitone);
        if (degIdx !== undefined) {
          pentBoxNotes.push({
            stringIndex,
            fret,
            midi,
            frequencyHz: midiToFrequencyHz(midi),
            note: semitoneToNoteName(semitone, preferFlats),
            degreeIndex: degIdx,
            isRoot: semitone === rootSemitone,
          });
          foundOnString += 1;
          nextMinMidi = midi + 1;
        }
      }
    });

    if (!isBlues) {
      return pentBoxNotes;
    }

    // Integrate b5 blue note into the 5-position pentatonic box where it belongs
    const b5Semitone = (rootSemitone + 6) % 12;
    const boxMinFret = Math.min(...pentBoxNotes.map((n) => n.fret));
    const boxMaxFret = Math.max(...pentBoxNotes.map((n) => n.fret));
    const bluesNotes: FretboardPositionNote[] = [...pentBoxNotes];

    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      const strNotes = pentBoxNotes.filter((n) => n.stringIndex === stringIndex);
      if (strNotes.length < 2) continue;
      const openMidi = GUITAR_STANDARD_TUNING_MIDI[stringIndex];
      const f1 = strNotes[0].fret;
      const f2 = strNotes[1].fret;

      for (let fret = boxMinFret; fret <= boxMaxFret; fret++) {
        const midi = openMidi + fret;
        if (midi % 12 !== b5Semitone) continue;
        // Include b5 when it sits between the 2 pentatonic notes or adjacent to 4/5 inside box bounds
        const between = fret > f1 && fret < f2;
        const adjacentInBox =
          (fret === f2 + 1 || fret === f1 - 1) &&
          (strNotes.some((n) => n.degreeIndex === 2 || n.degreeIndex === 3));
        if (between || adjacentInBox) {
          bluesNotes.push({
            stringIndex,
            fret,
            midi,
            frequencyHz: midiToFrequencyHz(midi),
            note: semitoneToNoteName(b5Semitone, preferFlats),
            degreeIndex: 3, // b5 index in BLUES [1, b3, 4, b5, 5, b7]
            isRoot: false,
          });
        }
      }
    }

    return bluesNotes.sort((a, b) =>
      a.stringIndex !== b.stringIndex
        ? a.stringIndex - b.stringIndex
        : a.fret - b.fret,
    );
  }

  // 7-note scales and church modes: 7-position window, strictly ascending pitch from 6th to 1st string
  const ranges = getGuitarPositions(root, intervals, scaleId);
  const range = ranges.find((r) => r.position === position) ?? ranges[0];
  const raw = getFretboardPositions(
    root,
    intervals,
    range.minFret,
    range.maxFret,
  );

  const ordered: FretboardPositionNote[] = [];
  let lastMidi = -1;
  for (const note of raw) {
    if (note.midi > lastMidi) {
      ordered.push(note);
      lastMidi = note.midi;
    }
  }
  return ordered;
}

/**
 * Generates guitar fretboard positions for the given root and scale intervals
 * within [minFret, maxFret] (defaults to frets 0–15).
 */
export function getFretboardPositions(
  root: NoteName,
  intervals: number[],
  minFret = 0,
  maxFret = 15,
): FretboardPositionNote[] {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const preferFlats = FLAT_ROOTS.has(root);
  const intervalSet = new Map<number, number>();
  intervals.forEach((iv, idx) => intervalSet.set((rootSemitone + iv) % 12, idx));

  const positions: FretboardPositionNote[] = [];

  GUITAR_STANDARD_TUNING_MIDI.forEach((openMidi, stringIndex) => {
    for (let fret = minFret; fret <= maxFret; fret++) {
      const midi = openMidi + fret;
      const semitone = midi % 12;
      const degreeIndex = intervalSet.get(semitone);
      if (degreeIndex !== undefined) {
        positions.push({
          stringIndex,
          fret,
          midi,
          frequencyHz: midiToFrequencyHz(midi),
          note: semitoneToNoteName(semitone, preferFlats),
          degreeIndex,
          isRoot: semitone === rootSemitone,
        });
      }
    }
  });

  return positions;
}

/**
 * Generates piano keyboard note mappings across [startMidi, endMidi]
 * (defaults to E2=40 through C6=84 to cover 2-octave guitar/piano ranges for all 12 roots).
 */
export function getKeyboardNotes(
  root: NoteName,
  intervals: number[],
  startMidi = 40,
  endMidi = 84,
): KeyboardNote[] {
  const rootSemitone = NOTE_TO_SEMITONE[root];
  const preferFlats = FLAT_ROOTS.has(root);
  const intervalSet = new Map<number, number>();
  intervals.forEach((iv, idx) => intervalSet.set((rootSemitone + iv) % 12, idx));

  const keys: KeyboardNote[] = [];
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const semitone = midi % 12;
    const degreeIndex = intervalSet.get(semitone) ?? null;
    keys.push({
      midi,
      note: semitoneToNoteName(semitone, preferFlats),
      frequencyHz: midiToFrequencyHz(midi),
      isBlackKey: BLACK_KEY_SEMITONES.has(semitone),
      inScale: degreeIndex !== null,
      isRoot: semitone === rootSemitone,
      degreeIndex,
    });
  }

  return keys;
}
