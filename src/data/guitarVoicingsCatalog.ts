import type { Chord, NoteName } from '../types/music';
import { spellChordToneNote } from './chords';
import { GUITAR_STANDARD_TUNING_MIDI, NOTE_TO_SEMITONE } from './scalesAndModes';

export type VoicingSystem =
  | 'Drop 2'
  | 'Drop 3'
  | '4ª cuerda'
  | 'Posición abierta'
  | 'Extensión';

export interface VerifiedVoicing {
  id: string;
  system: VoicingSystem;
  roleLabel: string;
  anchorString: 0 | 1 | 2 | 3 | 4 | 5;
  frets: [
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
  ];
  expectedDegrees: [
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
  ];
}

export interface RenderedDiagramNote {
  stringIndex: number;
  fret: number;
  degreeLabel: string;
  isRoot: boolean;
  note: NoteName;
  semitoneFromRoot: number;
}

export interface RenderedChordDiagram {
  id: string;
  system: VoicingSystem;
  name: string;
  root: NoteName;
  symbol: string;
  mutedStrings: number[];
  notes: RenderedDiagramNote[];
  minFret: number;
  maxFret: number;
}

export const VERIFIED_GUITAR_VOICINGS: Record<string, VerifiedVoicing[]> = {
  maj7: [
    {
      id: 'maj7-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 1, 1, 0, null],
      expectedDegrees: ['1', null, '7', '3', '5', null],
    },
    {
      id: 'maj7-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 1, 2, null],
      expectedDegrees: [null, '1', '5', '7', '3', null],
    },
    {
      id: 'maj7-drop3-b',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 2',
      anchorString: 1,
      frets: [null, 0, null, 1, 2, 0],
      expectedDegrees: [null, '1', null, '7', '3', '5'],
    },
    {
      id: 'maj7-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 2, 2],
      expectedDegrees: [null, null, '1', '5', '7', '3'],
    },
    {
      id: 'maj7-drop2-b',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 2',
      anchorString: 1,
      frets: [null, -1, 1, 0, 0, null],
      expectedDegrees: [null, '3', '7', '5', '1', null],
    },
    {
      id: 'maj7-drop2-c',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 3',
      anchorString: 1,
      frets: [null, 2, 2, 2, 0, null],
      expectedDegrees: [null, '5', '1', '3', '7', null],
    },
  ],

  min7: [
    {
      id: 'min7-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 0, 0, null],
      expectedDegrees: ['1', null, 'b7', 'b3', '5', null],
    },
    {
      id: 'min7-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 0, 1, null],
      expectedDegrees: [null, '1', '5', 'b7', 'b3', null],
    },
    {
      id: 'min7-drop3-b',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 2',
      anchorString: 1,
      frets: [null, 0, null, 0, 1, 0],
      expectedDegrees: [null, '1', null, 'b7', 'b3', '5'],
    },
    {
      id: 'min7-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 1, 1],
      expectedDegrees: [null, null, '1', '5', 'b7', 'b3'],
    },
    {
      id: 'min7-drop2-b',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 2',
      anchorString: 1,
      frets: [null, -2, 0, -1, 0, null],
      expectedDegrees: [null, 'b3', 'b7', '5', '1', null],
    },
    {
      id: 'min7-drop2-c',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 3',
      anchorString: 1,
      frets: [null, 2, 2, 1, 0, null],
      expectedDegrees: [null, '5', '1', 'b3', 'b7', null],
    },
  ],

  dom7: [
    {
      id: 'dom7-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, 0, null],
      expectedDegrees: ['1', null, 'b7', '3', '5', null],
    },
    {
      id: 'dom7-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 0, 2, null],
      expectedDegrees: [null, '1', '5', 'b7', '3', null],
    },
    {
      id: 'dom7-drop3-b',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 2',
      anchorString: 1,
      frets: [null, 0, null, 0, 2, 0],
      expectedDegrees: [null, '1', null, 'b7', '3', '5'],
    },
    {
      id: 'dom7-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 1, 2],
      expectedDegrees: [null, null, '1', '5', 'b7', '3'],
    },
    {
      id: 'dom7-drop2-b',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 2',
      anchorString: 1,
      frets: [null, -1, 0, 0, 0, null],
      expectedDegrees: [null, '3', 'b7', '5', '1', null],
    },
    {
      id: 'dom7-drop2-c',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 3',
      anchorString: 1,
      frets: [null, 2, 2, 1, 1, null],
      expectedDegrees: [null, '5', '1', '3', 'b7', null],
    },
  ],

  m7b5: [
    {
      id: 'm7b5-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 0, -1, null],
      expectedDegrees: ['1', null, 'b7', 'b3', 'b5', null],
    },
    {
      id: 'm7b5-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 1, 0, 1, null],
      expectedDegrees: [null, '1', 'b5', 'b7', 'b3', null],
    },
    {
      id: 'm7b5-drop3-b',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 2',
      anchorString: 1,
      frets: [null, 0, null, 0, 1, -1],
      expectedDegrees: [null, '1', null, 'b7', 'b3', 'b5'],
    },
    {
      id: 'm7b5-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 1, 1, 1],
      expectedDegrees: [null, null, '1', 'b5', 'b7', 'b3'],
    },
  ],

  dim7: [
    {
      id: 'dim7-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, -1, 0, -1, null],
      expectedDegrees: ['1', null, 'bb7', 'b3', 'b5', null],
    },
    {
      id: 'dim7-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 1, -1, 1, null],
      expectedDegrees: [null, '1', 'b5', 'bb7', 'b3', null],
    },
    {
      id: 'dim7-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 1, 0, 1],
      expectedDegrees: [null, null, '1', 'b5', 'bb7', 'b3'],
    },
  ],

  maj: [
    {
      id: 'maj-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 0,
      frets: [0, 2, 2, 1, null, null],
      expectedDegrees: ['1', '5', '1', '3', null, null],
    },
    {
      id: 'maj-b',
      system: 'Posición abierta',
      roleLabel: 'Posición 2',
      anchorString: 1,
      frets: [null, 0, 2, 2, 2, null],
      expectedDegrees: [null, '1', '5', '1', '3', null],
    },
    {
      id: 'maj-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 3, 2],
      expectedDegrees: [null, null, '1', '5', '1', '3'],
    },
  ],

  min: [
    {
      id: 'min-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 0,
      frets: [0, 2, 2, 0, null, null],
      expectedDegrees: ['1', '5', '1', 'b3', null, null],
    },
    {
      id: 'min-b',
      system: 'Posición abierta',
      roleLabel: 'Posición 2',
      anchorString: 1,
      frets: [null, 0, 2, 2, 1, null],
      expectedDegrees: [null, '1', '5', '1', 'b3', null],
    },
    {
      id: 'min-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 3, 1],
      expectedDegrees: [null, null, '1', '5', '1', 'b3'],
    },
  ],

  sus2: [
    {
      id: 'sus2-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 2, 0, null],
      expectedDegrees: [null, '1', '5', '1', '2', null],
    },
    {
      id: 'sus2-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 3, 0],
      expectedDegrees: [null, null, '1', '5', '1', '2'],
    },
    {
      id: 'sus2-b',
      system: 'Posición abierta',
      roleLabel: 'Posición 2',
      anchorString: 0,
      frets: [0, 2, 4, null, null, null],
      expectedDegrees: ['1', '5', '2', null, null, null],
    },
  ],

  sus4: [
    {
      id: 'sus4-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 0,
      frets: [0, 2, 2, 2, null, null],
      expectedDegrees: ['1', '5', '1', '4', null, null],
    },
    {
      id: 'sus4-b',
      system: 'Posición abierta',
      roleLabel: 'Posición 2',
      anchorString: 1,
      frets: [null, 0, 2, 2, 3, null],
      expectedDegrees: [null, '1', '5', '1', '4', null],
    },
    {
      id: 'sus4-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 3, 3],
      expectedDegrees: [null, null, '1', '5', '1', '4'],
    },
  ],

  dim: [
    {
      id: 'dim-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 1,
      frets: [null, 0, 1, 2, null, null],
      expectedDegrees: [null, '1', 'b5', '1', null, null],
    },
    {
      id: 'dim-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 1, 3, null],
      expectedDegrees: [null, null, '1', 'b5', '1', null],
    },
  ],

  aug: [
    {
      id: 'aug-a',
      system: 'Posición abierta',
      roleLabel: 'Posición 1',
      anchorString: 1,
      frets: [null, 0, 3, 2, 2, null],
      expectedDegrees: [null, '1', '#5', '1', '3', null],
    },
    {
      id: 'aug-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 3, 3, 2],
      expectedDegrees: [null, null, '1', '#5', '1', '3'],
    },
  ],

  '6': [
    {
      id: '6-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, -1, 1, 0, null],
      expectedDegrees: ['1', null, '6', '3', '5', null],
    },
    {
      id: '6-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, -1, 2, null],
      expectedDegrees: [null, '1', '5', '6', '3', null],
    },
    {
      id: '6-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 0, 2],
      expectedDegrees: [null, null, '1', '5', '6', '3'],
    },
  ],

  m6: [
    {
      id: 'm6-drop3-a',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, -1, 0, 0, null],
      expectedDegrees: ['1', null, '6', 'b3', '5', null],
    },
    {
      id: 'm6-drop2-a',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, -1, 1, null],
      expectedDegrees: [null, '1', '5', '6', 'b3', null],
    },
    {
      id: 'm6-4th-a',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 0, 1],
      expectedDegrees: [null, null, '1', '5', '6', 'b3'],
    },
  ],

  '6_9': [
    {
      id: '6-9-a',
      system: 'Extensión',
      roleLabel: '6/9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, -1, 0, null],
      expectedDegrees: [null, '1', '3', '6', '9', null],
    },
    {
      id: '6-9-b',
      system: 'Extensión',
      roleLabel: '6/9 · Posición 2',
      anchorString: 0,
      frets: [0, -1, -1, 1, null, null],
      expectedDegrees: ['1', '3', '6', '9', null, null],
    },
    {
      id: '6-9-4th',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, -1, 0, 0],
      expectedDegrees: [null, null, '1', '3', '6', '9'],
    },
  ],

  add9: [
    {
      id: 'add9-a',
      system: 'Extensión',
      roleLabel: 'add9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 4, 2, null],
      expectedDegrees: [null, '1', '5', '9', '3', null],
    },
    {
      id: 'add9-4th',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 3, 0],
      expectedDegrees: [null, null, '1', '5', '1', '9'],
    },
    {
      id: 'add9-b',
      system: 'Extensión',
      roleLabel: 'add9 · Posición 2',
      anchorString: 0,
      frets: [0, 2, 4, 1, null, null],
      expectedDegrees: ['1', '5', '9', '3', null, null],
    },
  ],

  madd9: [
    {
      id: 'madd9-a',
      system: 'Extensión',
      roleLabel: 'm(add9) · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 4, 1, null],
      expectedDegrees: [null, '1', '5', '9', 'b3', null],
    },
    {
      id: 'madd9-b',
      system: 'Extensión',
      roleLabel: 'm(add9) · Posición 2',
      anchorString: 0,
      frets: [0, 2, 4, 0, null, null],
      expectedDegrees: ['1', '5', '9', 'b3', null, null],
    },
  ],

  maj9: [
    {
      id: 'maj9-a',
      system: 'Extensión',
      roleLabel: 'maj9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, 1, 0, null],
      expectedDegrees: [null, '1', '3', '7', '9', null],
    },
    {
      id: 'maj9-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 2, 2, 1, 2, null],
      expectedDegrees: [null, '9', '5', '7', '3', null],
    },
    {
      id: 'maj9-4th',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, -1, 0, 0],
      expectedDegrees: [null, null, '1', '3', '7', '9'],
    },
  ],

  min9: [
    {
      id: 'min9-a',
      system: 'Extensión',
      roleLabel: 'm9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -2, 0, 0, null],
      expectedDegrees: [null, '1', 'b3', 'b7', '9', null],
    },
    {
      id: 'min9-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 2, 2, 0, 1, null],
      expectedDegrees: [null, '9', '5', 'b7', 'b3', null],
    },
    {
      id: 'min9-b',
      system: 'Extensión',
      roleLabel: 'm9 · Posición 2',
      anchorString: 0,
      frets: [0, null, 0, 0, 0, 2],
      expectedDegrees: ['1', null, 'b7', 'b3', '5', '9'],
    },
  ],

  '9': [
    {
      id: 'dom9-a',
      system: 'Extensión',
      roleLabel: '9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, 0, 0, null],
      expectedDegrees: [null, '1', '3', 'b7', '9', null],
    },
    {
      id: 'dom9-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 2, 2, 0, 2, null],
      expectedDegrees: [null, '9', '5', 'b7', '3', null],
    },
    {
      id: 'dom9-b',
      system: 'Extensión',
      roleLabel: '9 · Posición 2',
      anchorString: 0,
      frets: [0, null, 0, 1, 0, 2],
      expectedDegrees: ['1', null, 'b7', '3', '5', '9'],
    },
  ],

  '13': [
    {
      id: 'dom13-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, 2, null],
      expectedDegrees: ['1', null, 'b7', '3', '13', null],
    },
    {
      id: 'dom13-a',
      system: 'Extensión',
      roleLabel: '13 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, 0, 0, 2],
      expectedDegrees: [null, '1', '3', 'b7', '9', '13'],
    },
  ],

  '7sus4': [
    {
      id: '7sus4-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 2, 0, null],
      expectedDegrees: ['1', null, 'b7', '4', '5', null],
    },
    {
      id: '7sus4-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 2, 0, 3, null],
      expectedDegrees: [null, '1', '5', 'b7', '4', null],
    },
    {
      id: '7sus4-4th',
      system: '4ª cuerda',
      roleLabel: '4ª cuerda · Posición 1',
      anchorString: 2,
      frets: [null, null, 0, 2, 1, 3],
      expectedDegrees: [null, null, '1', '5', 'b7', '4'],
    },
  ],

  '7b9': [
    {
      id: '7b9-a',
      system: 'Extensión',
      roleLabel: '7b9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, 0, -1, null],
      expectedDegrees: [null, '1', '3', 'b7', 'b9', null],
    },
    {
      id: '7b9-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, -1, null],
      expectedDegrees: ['1', null, 'b7', '3', 'b9', null],
    },
  ],

  '7#9': [
    {
      id: '7sharp9-a',
      system: 'Extensión',
      roleLabel: '7#9 · Posición 1',
      anchorString: 1,
      frets: [null, 0, -1, 0, 1, null],
      expectedDegrees: [null, '1', '3', 'b7', '#9', null],
    },
  ],

  '7#5': [
    {
      id: '7sharp5-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, 1, null],
      expectedDegrees: ['1', null, 'b7', '3', '#5', null],
    },
    {
      id: '7sharp5-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 3, 0, 2, null],
      expectedDegrees: [null, '1', '#5', 'b7', '3', null],
    },
  ],

  '7b5': [
    {
      id: '7flat5-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, -1, null],
      expectedDegrees: ['1', null, 'b7', '3', 'b5', null],
    },
    {
      id: '7flat5-drop2',
      system: 'Drop 2',
      roleLabel: 'Drop 2 · Posición 1',
      anchorString: 1,
      frets: [null, 0, 1, 0, 2, null],
      expectedDegrees: [null, '1', 'b5', 'b7', '3', null],
    },
  ],

  '7alt': [
    {
      id: '7alt-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, 1, null],
      expectedDegrees: ['1', null, 'b7', '3', 'b13', null],
    },
    {
      id: '7alt-a',
      system: 'Extensión',
      roleLabel: '7alt · Posición 2',
      anchorString: 1,
      frets: [null, 0, -1, 0, 1, null],
      expectedDegrees: [null, '1', '3', 'b7', '#9', null],
    },
  ],

  '7b13': [
    {
      id: '7b13-drop3',
      system: 'Drop 3',
      roleLabel: 'Drop 3 · Posición 1',
      anchorString: 0,
      frets: [0, null, 0, 1, 1, null],
      expectedDegrees: ['1', null, 'b7', '3', 'b13', null],
    },
  ],
};

export function resolveVerifiedChordDegree(
  chord: Chord,
  semitoneFromRoot: number,
  preferredDegree?: string | null,
): string | null {
  const allowedSemitones = new Set(
    chord.intervals.map((iv) => (((iv % 12) + 12) % 12)),
  );
  if (!allowedSemitones.has(semitoneFromRoot)) {
    return null;
  }

  const hasCompound = (minSemitones: number) =>
    chord.intervals.some((iv) => iv >= minSemitones);

  switch (semitoneFromRoot) {
    case 0:
      return '1';
    case 1:
      return hasCompound(13) ? 'b9' : 'b2';
    case 2:
      if (chord.quality === 'sus2') return '2';
      return hasCompound(13) || preferredDegree === '9' ? '9' : '2';
    case 3:
      return chord.quality === '7#9' || chord.quality === '7alt'
        ? '#9'
        : 'b3';
    case 4:
      return '3';
    case 5:
      if (chord.quality.includes('sus4')) return '4';
      return hasCompound(16) ? '11' : '4';
    case 6:
      return hasCompound(17) ? '#11' : 'b5';
    case 7:
      return '5';
    case 8:
      return hasCompound(19) || chord.quality === '7alt' || chord.quality === '7b13'
        ? 'b13'
        : '#5';
    case 9:
      if (chord.quality === 'dim7') return 'bb7';
      return hasCompound(20) ? '13' : '6';
    case 10:
      return 'b7';
    case 11:
      return '7';
    default:
      return null;
  }
}

export function getVerifiedChordDiagrams(chord: Chord): RenderedChordDiagram[] {
  const presets = VERIFIED_GUITAR_VOICINGS[chord.quality];
  if (!presets || presets.length === 0) {
    return [];
  }

  const rootPc = NOTE_TO_SEMITONE[chord.root] ?? 0;
  const diagrams: RenderedChordDiagram[] = [];

  for (const preset of presets) {
    const anchorOpenMidi =
      GUITAR_STANDARD_TUNING_MIDI[preset.anchorString] ?? 45;
    const anchorOpenPc = ((anchorOpenMidi % 12) + 12) % 12;

    const minOffset = Math.min(
      0,
      ...preset.frets.filter((f): f is number => f !== null),
    );
    let baseRootFret = (rootPc - anchorOpenPc + 12) % 12;
    if (baseRootFret + minOffset < 0) {
      baseRootFret += 12;
    }

    const mutedStrings: number[] = [];
    const notes: RenderedDiagramNote[] = [];
    let voicingValid = true;

    for (let s = 0; s < 6; s++) {
      const offset = preset.frets[s];
      const expectedDegree = preset.expectedDegrees[s];

      if (offset === null || offset === undefined) {
        mutedStrings.push(s);
        continue;
      }

      const fret = baseRootFret + offset;
      if (fret < 0 || fret > 22) {
        voicingValid = false;
        break;
      }

      const openMidi = GUITAR_STANDARD_TUNING_MIDI[s] ?? 40;
      const openPc = ((openMidi % 12) + 12) % 12;
      const notePc = (openPc + fret) % 12;
      const semitoneFromRoot = (notePc - rootPc + 12) % 12;

      const resolvedDegree = resolveVerifiedChordDegree(
        chord,
        semitoneFromRoot,
        expectedDegree,
      );

      if (!resolvedDegree || (expectedDegree && resolvedDegree !== expectedDegree)) {
        voicingValid = false;
        break;
      }

      const isRoot = semitoneFromRoot === 0;
      const note = spellChordToneNote(
        chord.root,
        semitoneFromRoot,
        Math.max(0, Math.floor(semitoneFromRoot / 2)),
        resolvedDegree,
      );

      notes.push({
        stringIndex: s,
        fret,
        degreeLabel: resolvedDegree,
        isRoot,
        note,
        semitoneFromRoot,
      });
    }

    if (!voicingValid || notes.length < 3) {
      continue;
    }

    const fretted = notes.map((n) => n.fret).filter((f) => f > 0);
    const minFret = fretted.length > 0 ? Math.min(...fretted) : 1;
    const maxFret = fretted.length > 0 ? Math.max(...fretted) : 4;

    diagrams.push({
      id: preset.id,
      system: preset.system,
      name: preset.roleLabel,
      root: chord.root,
      symbol: chord.symbol,
      mutedStrings,
      notes,
      minFret,
      maxFret,
    });
  }

  return diagrams;
}