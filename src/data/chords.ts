import type {
  Chart,
  ChartMeasure,
  Chord,
  HarmonicOption,
  NoteName,
} from '../types/music';
import type { TimeSignature } from '../types/rhythm';
import {
  getDiatonicNoteName,
  getStandardRootForScale,
  NOTE_TO_SEMITONE,
  ROOT_OPTIONS,
} from './scalesAndModes';

export interface ChordQualitySpec {
  quality: string;
  symbolSuffix: string;
  name: string;
  intervals: number[];
  degreeLabels: string[];
  tensions: string[];
}

/**
 * Guitar voicing figure on standard tuning (E2=40, A2=45, D3=50, G3=55, B3=59, E4=64).
 * stringFrets has 6 entries ordered from low E (index 0) to high e (index 5).
 * null = muted string (X), number = fret offset relative to root fret on anchor string.
 */
export interface GuitarChordShape {
  id: string;
  name: string;
  rootStringIndex: number; // 0 = low E, 1 = A, 2 = D
  /** Semitone interval from root for each of the 6 strings (index 0=E..5=e), or null if muted */
  stringIntervals: Array<number | null>;
  /** Degree label ('1', 'b3', '3', '5', 'b5', 'b7', '7', '9', etc.) per string, or null */
  stringDegrees: Array<string | null>;
  intervals: number[];
}

export const CHORD_QUALITY_SPECS: ChordQualitySpec[] = [
  { quality: 'maj', symbolSuffix: '', name: 'Mayor (Tríada)', intervals: [0, 4, 7], degreeLabels: ['1', '3', '5'], tensions: ['9', '6', '7'] },
  { quality: 'min', symbolSuffix: 'm', name: 'Menor (Tríada)', intervals: [0, 3, 7], degreeLabels: ['1', 'b3', '5'], tensions: ['9', '11', 'b7'] },
  { quality: 'dim', symbolSuffix: 'dim', name: 'Disminuido (Tríada)', intervals: [0, 3, 6], degreeLabels: ['1', 'b3', 'b5'], tensions: ['bb7', '9'] },
  { quality: 'aug', symbolSuffix: 'aug', name: 'Aumentado', intervals: [0, 4, 8], degreeLabels: ['1', '3', '#5'], tensions: ['9', '#9', '7'] },
  { quality: 'sus4', symbolSuffix: 'sus4', name: 'Sus4', intervals: [0, 5, 7], degreeLabels: ['1', '4', '5'], tensions: ['9', 'b7', '13'] },
  { quality: 'sus2', symbolSuffix: 'sus2', name: 'Sus2', intervals: [0, 2, 7], degreeLabels: ['1', '2', '5'], tensions: ['5', '7'] },

  { quality: '6', symbolSuffix: '6', name: 'Mayor 6', intervals: [0, 4, 7, 9], degreeLabels: ['1', '3', '5', '6'], tensions: ['9', '#11'] },
  { quality: 'm6', symbolSuffix: 'm6', name: 'Menor 6', intervals: [0, 3, 7, 9], degreeLabels: ['1', 'b3', '5', '6'], tensions: ['9', '11'] },
  { quality: 'add9', symbolSuffix: 'add9', name: 'Add9', intervals: [0, 4, 7, 14], degreeLabels: ['1', '3', '5', '9'], tensions: ['13', '#11'] },
  { quality: 'madd9', symbolSuffix: 'm(add9)', name: 'Menor Add9', intervals: [0, 3, 7, 14], degreeLabels: ['1', 'b3', '5', '9'], tensions: ['11', 'b7'] },
  { quality: '6_9', symbolSuffix: '6/9', name: 'Mayor 6/9', intervals: [0, 4, 7, 9, 14], degreeLabels: ['1', '3', '5', '6', '9'], tensions: ['#11'] },

  { quality: 'maj7', symbolSuffix: 'maj7', name: 'Mayor 7', intervals: [0, 4, 7, 11], degreeLabels: ['1', '3', '5', '7'], tensions: ['9', '#11', '13'] },
  { quality: 'dom7', symbolSuffix: '7', name: 'Dominante 7', intervals: [0, 4, 7, 10], degreeLabels: ['1', '3', '5', 'b7'], tensions: ['9', '13', '#11', 'b9', '#9', 'b13'] },
  { quality: 'min7', symbolSuffix: 'm7', name: 'Menor 7', intervals: [0, 3, 7, 10], degreeLabels: ['1', 'b3', '5', 'b7'], tensions: ['9', '11', '13'] },
  { quality: 'm7b5', symbolSuffix: 'm7b5', name: 'Semidisminuido (m7b5)', intervals: [0, 3, 6, 10], degreeLabels: ['1', 'b3', 'b5', 'b7'], tensions: ['9', '11', 'b13'] },
  { quality: 'dim7', symbolSuffix: 'dim7', name: 'Disminuido 7', intervals: [0, 3, 6, 9], degreeLabels: ['1', 'b3', 'b5', 'bb7'], tensions: ['9', '11', 'maj7'] },
  { quality: 'minMaj7', symbolSuffix: 'm(maj7)', name: 'Menor-Mayor 7', intervals: [0, 3, 7, 11], degreeLabels: ['1', 'b3', '5', '7'], tensions: ['9', '11', '13'] },
  { quality: '7sus4', symbolSuffix: '7sus4', name: '7sus4', intervals: [0, 5, 7, 10], degreeLabels: ['1', '4', '5', 'b7'], tensions: ['9', '13'] },
  { quality: 'augMaj7', symbolSuffix: 'maj7#5', name: 'Aumentado Maj7', intervals: [0, 4, 8, 11], degreeLabels: ['1', '3', '#5', '7'], tensions: ['9', '#11'] },
  { quality: '7b5', symbolSuffix: '7b5', name: '7b5', intervals: [0, 4, 6, 10], degreeLabels: ['1', '3', 'b5', 'b7'], tensions: ['9', 'b13'] },
  { quality: '7#5', symbolSuffix: '7#5', name: '7#5', intervals: [0, 4, 8, 10], degreeLabels: ['1', '3', '#5', 'b7'], tensions: ['9', '#9'] },

  { quality: 'maj9', symbolSuffix: 'maj9', name: 'Mayor 9', intervals: [0, 4, 7, 11, 14], degreeLabels: ['1', '3', '5', '7', '9'], tensions: ['#11', '13'] },
  { quality: '9', symbolSuffix: '9', name: 'Dominante 9', intervals: [0, 4, 7, 10, 14], degreeLabels: ['1', '3', '5', 'b7', '9'], tensions: ['13', '#11'] },
  { quality: 'min9', symbolSuffix: 'm9', name: 'Menor 9', intervals: [0, 3, 7, 10, 14], degreeLabels: ['1', 'b3', '5', 'b7', '9'], tensions: ['11', '13'] },
  { quality: 'maj13', symbolSuffix: 'maj13', name: 'Mayor 13', intervals: [0, 4, 7, 11, 14, 21], degreeLabels: ['1', '3', '5', '7', '9', '13'], tensions: ['#11'] },
  { quality: '13', symbolSuffix: '13', name: 'Dominante 13', intervals: [0, 4, 7, 10, 14, 21], degreeLabels: ['1', '3', '5', 'b7', '9', '13'], tensions: ['#11'] },
  { quality: 'min11', symbolSuffix: 'm11', name: 'Menor 11', intervals: [0, 3, 7, 10, 14, 17], degreeLabels: ['1', 'b3', '5', 'b7', '9', '11'], tensions: ['13'] },

  { quality: '7alt', symbolSuffix: '7alt', name: '7 Alterado', intervals: [0, 4, 10, 13, 15], degreeLabels: ['1', '3', 'b7', 'b9', '#9'], tensions: ['b13', '#5'] },
  { quality: '7b9', symbolSuffix: '7b9', name: '7b9', intervals: [0, 4, 7, 10, 13], degreeLabels: ['1', '3', '5', 'b7', 'b9'], tensions: ['b13', '#11'] },
  { quality: '7#9', symbolSuffix: '7#9', name: '7#9', intervals: [0, 4, 7, 10, 15], degreeLabels: ['1', '3', '5', 'b7', '#9'], tensions: ['b13', '#11'] },
  { quality: '7b13', symbolSuffix: '7b13', name: '7b13', intervals: [0, 4, 7, 10, 20], degreeLabels: ['1', '3', '5', 'b7', 'b13'], tensions: ['9', 'b9', '#9'] },
];

export const CHORD_QUALITY_MAP: Record<string, ChordQualitySpec> =
  Object.fromEntries(CHORD_QUALITY_SPECS.map((spec) => [spec.quality, spec]));

export function createChord(root: NoteName, quality: string): Chord {
  const spec = CHORD_QUALITY_MAP[quality] ?? CHORD_QUALITY_MAP.maj;
  return {
    id: `${root}-${spec.quality}`,
    root,
    quality: spec.quality,
    symbol: `${root}${spec.symbolSuffix}`,
    intervals: [...spec.intervals],
    tensions: [...spec.tensions],
  };
}

export function spellChordToneNote(
  root: NoteName,
  intervalSemitones: number,
  degreeIndex: number,
  degreeLabel: string,
): NoteName {
  return getDiatonicNoteName(root, intervalSemitones, degreeIndex, degreeLabel);
}

export function transposeNote(
  note: NoteName,
  semitoneDelta: number,
  preferFlats = false,
): NoteName {
  const basePc = NOTE_TO_SEMITONE[note] ?? 0;
  const targetPc = (((basePc + semitoneDelta) % 12) + 12) % 12;
  const option = ROOT_OPTIONS.find((r) => r.pitchClass === targetPc);
  if (!option) return note;
  const useFlat = note.includes('b')
    ? true
    : note.includes('#')
      ? false
      : preferFlats;
  if (useFlat && option.flatNote) return option.flatNote;
  if (!useFlat && option.sharpNote) return option.sharpNote;
  return option.defaultNote;
}

export function buildGuitarShapesForChord(chord: Chord): GuitarChordShape[] {
  const { quality } = chord;

  if (['min7', 'min9', 'min11', 'min', 'm6', 'madd9'].includes(quality)) {
    const isSixth = quality === 'm6';
    const isAdd9 = quality === 'madd9';
    return [
      {
        id: `${quality}-pos-6`,
        name: isSixth
          ? 'Raíz en 6ª cuerda (1 - 6 - b3 - 5)'
          : isAdd9
            ? 'Raíz en 6ª cuerda (1 - 9 - b3 - 5)'
            : 'Raíz en 6ª cuerda (1 - b7 - b3 - 5)',
        rootStringIndex: 0,
        stringIntervals: [
          0,
          null,
          isSixth ? 9 : isAdd9 ? 14 : 10,
          15,
          19,
          null,
        ],
        stringDegrees: [
          '1',
          null,
          isSixth ? '6' : isAdd9 ? '9' : 'b7',
          'b3',
          '5',
          null,
        ],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-5`,
        name: isSixth
          ? 'Raíz en 5ª cuerda (1 - 5 - 6 - b3)'
          : isAdd9
            ? 'Raíz en 5ª cuerda (1 - 5 - 9 - b3)'
            : 'Raíz en 5ª cuerda (1 - 5 - b7 - b3)',
        rootStringIndex: 1,
        stringIntervals: [
          null,
          0,
          7,
          isSixth ? 9 : isAdd9 ? 14 : 10,
          15,
          null,
        ],
        stringDegrees: [
          null,
          '1',
          '5',
          isSixth ? '6' : isAdd9 ? '9' : 'b7',
          'b3',
          null,
        ],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-4`,
        name: 'Raíz en 4ª cuerda (1 - b3 - 5)',
        rootStringIndex: 2,
        stringIntervals: [null, null, 0, 15, 19, null],
        stringDegrees: [null, null, '1', 'b3', '5', null],
        intervals: [...chord.intervals],
      },
    ];
  }

  if (['maj', 'maj7', 'maj9', 'maj13', '6', '6_9', 'add9'].includes(quality)) {
    const isSixth = quality === '6' || quality === '6_9';
    const isAdd9 = quality === 'add9';
    const seventhSemitone = isSixth ? 9 : isAdd9 ? 14 : 11;
    const seventhLabel = isSixth ? '6' : isAdd9 ? '9' : '7';

    return [
      {
        id: `${quality}-pos-6`,
        name: `Raíz en 6ª cuerda (1 - ${seventhLabel} - 3 - 5)`,
        rootStringIndex: 0,
        stringIntervals: [0, null, seventhSemitone, 16, 19, null],
        stringDegrees: ['1', null, seventhLabel, '3', '5', null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-5`,
        name: `Raíz en 5ª cuerda (1 - 5 - ${seventhLabel} - 3)`,
        rootStringIndex: 1,
        stringIntervals: [null, 0, 7, seventhSemitone, 16, null],
        stringDegrees: [null, '1', '5', seventhLabel, '3', null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-4`,
        name: 'Raíz en 4ª cuerda (1 - 3 - 5)',
        rootStringIndex: 2,
        stringIntervals: [null, null, 0, 16, 19, null],
        stringDegrees: [null, null, '1', '3', '5', null],
        intervals: [...chord.intervals],
      },
    ];
  }

  if (quality === 'sus2') {
    return [
      {
        id: 'sus2-pos-6',
        name: 'Raíz en 6ª cuerda (1 - 5 - 2)',
        rootStringIndex: 0,
        stringIntervals: [0, null, 7, 14, null, null],
        stringDegrees: ['1', null, '5', '2', null, null],
        intervals: [0, 2, 7],
      },
      {
        id: 'sus2-pos-5',
        name: 'Raíz en 5ª cuerda (1 - 5 - 2 - 5)',
        rootStringIndex: 1,
        stringIntervals: [null, 0, 7, 14, 19, null],
        stringDegrees: [null, '1', '5', '2', '5', null],
        intervals: [0, 2, 7],
      },
      {
        id: 'sus2-pos-4',
        name: 'Raíz en 4ª cuerda (1 - 2 - 5)',
        rootStringIndex: 2,
        stringIntervals: [null, null, 0, 14, 19, null],
        stringDegrees: [null, null, '1', '2', '5', null],
        intervals: [0, 2, 7],
      },
    ];
  }

  if (quality === 'sus4' || quality === '7sus4') {
    const hasB7 = quality === '7sus4';
    return [
      {
        id: `${quality}-pos-6`,
        name: hasB7
          ? 'Raíz en 6ª cuerda (1 - b7 - 4 - 5)'
          : 'Raíz en 6ª cuerda (1 - 5 - 4)',
        rootStringIndex: 0,
        stringIntervals: [0, null, hasB7 ? 10 : 7, hasB7 ? 17 : 17, hasB7 ? 19 : null, null],
        stringDegrees: ['1', null, hasB7 ? 'b7' : '5', '4', hasB7 ? '5' : null, null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-5`,
        name: hasB7
          ? 'Raíz en 5ª cuerda (1 - 5 - b7 - 4)'
          : 'Raíz en 5ª cuerda (1 - 5 - 4 - 5)',
        rootStringIndex: 1,
        stringIntervals: [null, 0, 7, hasB7 ? 10 : 17, hasB7 ? 17 : 19, null],
        stringDegrees: [null, '1', '5', hasB7 ? 'b7' : '4', hasB7 ? '4' : '5', null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-4`,
        name: 'Raíz en 4ª cuerda (1 - 4 - 5)',
        rootStringIndex: 2,
        stringIntervals: [null, null, 0, 17, 19, null],
        stringDegrees: [null, null, '1', '4', '5', null],
        intervals: [...chord.intervals],
      },
    ];
  }

  if (quality === 'aug' || quality === 'maj7#5' || quality === '7#5') {
    const seventhSemitone =
      quality === 'maj7#5' ? 11 : quality === '7#5' ? 10 : null;
    const seventhLabel =
      quality === 'maj7#5' ? '7' : quality === '7#5' ? 'b7' : null;

    return [
      {
        id: `${quality}-pos-6`,
        name: seventhLabel
          ? `Raíz en 6ª cuerda (1 - ${seventhLabel} - 3 - #5)`
          : 'Raíz en 6ª cuerda (1 - #5 - 3)',
        rootStringIndex: 0,
        stringIntervals: [0, null, seventhSemitone, 16, 20, null],
        stringDegrees: ['1', null, seventhLabel, '3', '#5', null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-5`,
        name: seventhLabel
          ? `Raíz en 5ª cuerda (1 - #5 - ${seventhLabel} - 3)`
          : 'Raíz en 5ª cuerda (1 - #5 - 3 - #5)',
        rootStringIndex: 1,
        stringIntervals: [null, 0, 8, seventhSemitone, 16, null],
        stringDegrees: [null, '1', '#5', seventhLabel, '3', null],
        intervals: [...chord.intervals],
      },
    ];
  }

  if (['dom7', '9', '13', '7b5', '7alt', '7b9', '7#9', '7b13'].includes(quality)) {
    const fifthSemitone =
      quality === '7b5' || quality === '7alt' ? 6 : quality === '7b13' ? 20 : 7;
    const fifthLabel =
      quality === '7b5' || quality === '7alt'
        ? 'b5'
        : quality === '7b13'
          ? 'b13'
          : '5';
    const upperSemitone =
      quality === '9' || quality === '13'
        ? 14
        : quality === '7b9'
          ? 13
          : quality === '7#9'
            ? 15
            : 16;
    const upperLabel =
      quality === '9' || quality === '13'
        ? '9'
        : quality === '7b9'
          ? 'b9'
          : quality === '7#9'
            ? '#9'
            : '3';

    return [
      {
        id: `${quality}-pos-6`,
        name: `Raíz en 6ª cuerda (1 - b7 - 3 - ${fifthLabel})`,
        rootStringIndex: 0,
        stringIntervals: [0, null, 10, 16, fifthSemitone + 12, null],
        stringDegrees: ['1', null, 'b7', '3', fifthLabel, null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-5`,
        name: `Raíz en 5ª cuerda (1 - ${fifthLabel} - b7 - ${upperLabel})`,
        rootStringIndex: 1,
        stringIntervals: [null, 0, fifthSemitone, 10, upperSemitone, null],
        stringDegrees: [null, '1', fifthLabel, 'b7', upperLabel, null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-4`,
        name: `Raíz en 4ª cuerda (1 - 3 - b7 - ${upperLabel})`,
        rootStringIndex: 2,
        stringIntervals: [null, null, 0, 16, 10, upperSemitone],
        stringDegrees: [null, null, '1', '3', 'b7', upperLabel],
        intervals: [...chord.intervals],
      },
    ];
  }

  if (quality === 'm7b5' || quality === 'dim' || quality === 'dim7') {
    const seventhSemitone = quality === 'dim7' ? 9 : 10;
    const seventhLabel = quality === 'dim7' ? 'bb7' : 'b7';
    return [
      {
        id: `${quality}-pos-5`,
        name: `Raíz en 5ª cuerda (1 - b5 - ${seventhLabel} - b3)`,
        rootStringIndex: 1,
        stringIntervals: [null, 0, 6, seventhSemitone, 15, null],
        stringDegrees: [null, '1', 'b5', seventhLabel, 'b3', null],
        intervals: [...chord.intervals],
      },
      {
        id: `${quality}-pos-6`,
        name: `Raíz en 6ª cuerda (1 - ${seventhLabel} - b3 - b5)`,
        rootStringIndex: 0,
        stringIntervals: [0, null, seventhSemitone, 15, 18, null],
        stringDegrees: ['1', null, seventhLabel, 'b3', 'b5', null],
        intervals: [...chord.intervals],
      },
    ];
  }

  return [
    {
      id: 'default-maj-6',
      name: 'Raíz en 6ª cuerda (1 - 3 - 5)',
      rootStringIndex: 0,
      stringIntervals: [0, null, 16, 19, null, null],
      stringDegrees: ['1', null, '3', '5', null, null],
      intervals: [...chord.intervals],
    },
  ];
}

function offsetRoot(
  root: NoteName,
  semitoneOffset: number,
  intervalsForSpelling: number[],
): NoteName {
  const rootSemitone = NOTE_TO_SEMITONE[root] ?? 0;
  const targetSemitone = (((rootSemitone + semitoneOffset) % 12) + 12) % 12;
  return getStandardRootForScale(targetSemitone, intervalsForSpelling);
}

export function buildHarmonicOptionsForChord(chord: Chord): HarmonicOption[] {
  const { root, quality } = chord;

  if (['min7', 'min9', 'min11', 'min', 'm6', 'madd9'].includes(quality)) {
    const fourthRoot = offsetRoot(root, 5, [0, 3, 5, 7, 10]);
    const b7Root = offsetRoot(root, 10, [0, 4, 7]);
    return [
      {
        id: `${root}-${quality}-dorian`,
        label: `${root} Dórico`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 3, 5, 7, 9, 10],
        notes: `Sobre ${chord.symbol}: sonido menor con 6ª natural (13)`,
      },
      {
        id: `${root}-${quality}-aeolian`,
        label: `${root} Eólico (Menor natural)`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 3, 5, 7, 8, 10],
        notes: `Sobre ${chord.symbol}: menor natural con b6 (b13)`,
      },
      {
        id: `${root}-${quality}-pent-4`,
        label: `${fourthRoot} Pentatónica Menor`,
        kind: 'shifted_pentatonic',
        root: fourthRoot,
        intervals: [0, 3, 5, 7, 10],
        notes: `Sobre ${chord.symbol}: da color de 11ª, 9ª y b3`,
      },
      {
        id: `${root}-${quality}-us-bvii`,
        label: `Tríada Mayor de ${b7Root} (bVII)`,
        kind: 'superimposed_triad',
        root: b7Root,
        intervals: [0, 4, 7],
        notes: `Sobre ${chord.symbol}: aporta b7, 9ª y 11ª`,
      },
    ];
  }

  if (['maj', 'maj7', 'maj9', 'maj13', '6', '6_9', 'add9'].includes(quality)) {
    const thirdRoot = offsetRoot(root, 4, [0, 3, 5, 7, 10]);
    const secondRoot = offsetRoot(root, 2, [0, 4, 7]);
    return [
      {
        id: `${root}-${quality}-ionian`,
        label: `${root} Jónico (Mayor)`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 4, 5, 7, 9, 11],
        notes: `Sobre ${chord.symbol}: escala mayor estable con 4ª natural`,
      },
      {
        id: `${root}-${quality}-lydian`,
        label: `${root} Lidio`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 4, 6, 7, 9, 11],
        notes: `Sobre ${chord.symbol}: brillante con #11 (#4)`,
      },
      {
        id: `${root}-${quality}-pent-3`,
        label: `${thirdRoot} Pentatónica Menor`,
        kind: 'shifted_pentatonic',
        root: thirdRoot,
        intervals: [0, 3, 5, 7, 10],
        notes: `Sobre ${chord.symbol}: suena a 3, 5, 7, 9 y 13`,
      },
      {
        id: `${root}-${quality}-us-ii`,
        label: `Tríada Mayor de ${secondRoot} (II)`,
        kind: 'superimposed_triad',
        root: secondRoot,
        intervals: [0, 4, 7],
        notes: `Sobre ${chord.symbol}: aporta 9ª, #11ª y 13ª`,
      },
    ];
  }

  if (['dom7', '9', '13', '7sus4', '7b5', '7#5', '7alt', '7b9', '7#9', '7b13'].includes(quality)) {
    const b3Root = offsetRoot(root, 3, [0, 3, 5, 7, 10]);
    const iiRoot = offsetRoot(root, 2, [0, 4, 7]);
    return [
      {
        id: `${root}-${quality}-mixolydian`,
        label: `${root} Mixolidio`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 4, 5, 7, 9, 10],
        notes: `Sobre ${chord.symbol}: dominante estándar (1, 2, 3, 4, 5, 6, b7)`,
      },
      {
        id: `${root}-${quality}-lydian-dom`,
        label: `${root} Lidio Dominante`,
        kind: 'scale_mode',
        root,
        intervals: [0, 2, 4, 6, 7, 9, 10],
        notes: `Sobre ${chord.symbol}: dominante con #11 y 13`,
      },
      {
        id: `${root}-${quality}-pent-b3`,
        label: `${b3Root} Pentatónica Menor`,
        kind: 'shifted_pentatonic',
        root: b3Root,
        intervals: [0, 3, 5, 7, 10],
        notes: `Sobre ${chord.symbol}: da #9, 11 y b13`,
      },
      {
        id: `${root}-${quality}-us-ii`,
        label: `Tríada Mayor de ${iiRoot} (II)`,
        kind: 'superimposed_triad',
        root: iiRoot,
        intervals: [0, 4, 7],
        notes: `Sobre ${chord.symbol}: aporta 9ª, #11ª y 13ª`,
      },
    ];
  }

  return [
    {
      id: `${root}-${quality}-locrian-2`,
      label: `${root} Locrio #2`,
      kind: 'scale_mode',
      root,
      intervals: [0, 2, 3, 5, 6, 8, 10],
      notes: `Sobre ${chord.symbol}: ideal para semidisminuido con 9ª`,
    },
    {
      id: `${root}-${quality}-locrian`,
      label: `${root} Locrio`,
      kind: 'scale_mode',
      root,
      intervals: [0, 1, 3, 5, 6, 8, 10],
      notes: `Sobre ${chord.symbol}: semidisminuido/disminuido clásico`,
    },
  ];
}

function bar(
  measureNumber: number,
  entries: Array<{ root: NoteName; quality: string; durationBeats: number }>,
): ChartMeasure {
  return {
    measureNumber,
    slots: entries.map((entry) => {
      const chord = createChord(entry.root, entry.quality);
      return {
        chord,
        durationBeats: entry.durationBeats,
        harmonicOptions: buildHarmonicOptionsForChord(chord),
      };
    }),
  };
}

export const CHORD_CHARTS: Chart[] = [
  {
    id: 'ii-v-i-major-c',
    title: 'ii7 – V7 – Imaj7 (Mayor)',
    composer: 'Estándar Mayor',
    key: 'C',
    timeSignature: '4/4' as TimeSignature,
    defaultBpm: 96,
    measures: [
      bar(1, [{ root: 'D', quality: 'min7', durationBeats: 4 }]),
      bar(2, [{ root: 'G', quality: 'dom7', durationBeats: 4 }]),
      bar(3, [{ root: 'C', quality: 'maj7', durationBeats: 4 }]),
      bar(4, [{ root: 'C', quality: 'maj7', durationBeats: 4 }]),
    ],
  },
  {
    id: 'ii-v-i-major-split-c',
    title: 'ii7 – V7 – Imaj7 (Mayor · Dobles acordes)',
    composer: 'Ritmo Armónico Mayor',
    key: 'C',
    timeSignature: '4/4' as TimeSignature,
    defaultBpm: 104,
    measures: [
      bar(1, [
        { root: 'D', quality: 'min7', durationBeats: 2 },
        { root: 'G', quality: 'dom7', durationBeats: 2 },
      ]),
      bar(2, [{ root: 'C', quality: 'maj7', durationBeats: 4 }]),
      bar(3, [
        { root: 'D', quality: 'min7', durationBeats: 2 },
        { root: 'G', quality: 'dom7', durationBeats: 2 },
      ]),
      bar(4, [{ root: 'C', quality: 'maj7', durationBeats: 4 }]),
    ],
  },
  {
    id: 'ii-v-i-minor-a',
    title: 'iiø7 – V7 – im7 (Menor)',
    composer: 'Estándar Menor',
    key: 'A',
    timeSignature: '4/4' as TimeSignature,
    defaultBpm: 92,
    measures: [
      bar(1, [{ root: 'B', quality: 'm7b5', durationBeats: 4 }]),
      bar(2, [{ root: 'E', quality: 'dom7', durationBeats: 4 }]),
      bar(3, [{ root: 'A', quality: 'min7', durationBeats: 4 }]),
      bar(4, [{ root: 'A', quality: 'min7', durationBeats: 4 }]),
    ],
  },
  {
    id: 'ii-v-i-minor-split-a',
    title: 'iiø7 – V7 – im7 (Menor · Dobles acordes)',
    composer: 'Ritmo Armónico Menor',
    key: 'A',
    timeSignature: '4/4' as TimeSignature,
    defaultBpm: 98,
    measures: [
      bar(1, [
        { root: 'B', quality: 'm7b5', durationBeats: 2 },
        { root: 'E', quality: 'dom7', durationBeats: 2 },
      ]),
      bar(2, [{ root: 'A', quality: 'min7', durationBeats: 4 }]),
      bar(3, [
        { root: 'B', quality: 'm7b5', durationBeats: 2 },
        { root: 'E', quality: 'dom7', durationBeats: 2 },
      ]),
      bar(4, [{ root: 'A', quality: 'min7', durationBeats: 4 }]),
    ],
  },
];