export type TunableInstrument = 'guitar' | 'bass';

export interface TuningString {
  stringNumber: number;
  label: string;
  note: string;
  midi: number;
  frequencyHz: number;
}

export interface TuningPreset {
  id: string;
  instrument: TunableInstrument;
  name: string;
  description: string;
  strings: TuningString[];
}

export function midiToFrequencyHz(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

function makeStrings(
  entries: Array<{ label: string; note: string; midi: number }>,
): TuningString[] {
  return entries.map((item, idx) => ({
    stringNumber: idx + 1,
    label: item.label,
    note: item.note,
    midi: item.midi,
    frequencyHz: midiToFrequencyHz(item.midi),
  }));
}

export const TUNING_PRESETS: TuningPreset[] = [
  // ================= GUITARRA (6 CUERDAS) =================
  {
    id: 'guitar-standard',
    instrument: 'guitar',
    name: '6 cuerdas · Estándar (E A D G B E)',
    description: 'Afinación estándar de 6 cuerdas.',
    strings: makeStrings([
      { label: '6ª', note: 'E2', midi: 40 },
      { label: '5ª', note: 'A2', midi: 45 },
      { label: '4ª', note: 'D3', midi: 50 },
      { label: '3ª', note: 'G3', midi: 55 },
      { label: '2ª', note: 'B3', midi: 59 },
      { label: '1ª', note: 'E4', midi: 64 },
    ]),
  },
  {
    id: 'guitar-drop-d',
    instrument: 'guitar',
    name: '6 cuerdas · Drop D (D A D G B E)',
    description: '6ª cuerda un tono abajo para riffs y power chords.',
    strings: makeStrings([
      { label: '6ª', note: 'D2', midi: 38 },
      { label: '5ª', note: 'A2', midi: 45 },
      { label: '4ª', note: 'D3', midi: 50 },
      { label: '3ª', note: 'G3', midi: 55 },
      { label: '2ª', note: 'B3', midi: 59 },
      { label: '1ª', note: 'E4', midi: 64 },
    ]),
  },
  {
    id: 'guitar-d-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En D / 1 tono abajo (D G C F A D)',
    description: 'Afinación completa un tono abajo (D estándar), clásica en metal/rock.',
    strings: makeStrings([
      { label: '6ª', note: 'D2', midi: 38 },
      { label: '5ª', note: 'G2', midi: 43 },
      { label: '4ª', note: 'C3', midi: 48 },
      { label: '3ª', note: 'F3', midi: 53 },
      { label: '2ª', note: 'A3', midi: 57 },
      { label: '1ª', note: 'D4', midi: 62 },
    ]),
  },
  {
    id: 'guitar-csharp-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En C# / Db (C# F# B E G# C#)',
    description: 'Afinación completa 1.5 tonos abajo (C# / Db estándar).',
    strings: makeStrings([
      { label: '6ª', note: 'C#2', midi: 37 },
      { label: '5ª', note: 'F#2', midi: 42 },
      { label: '4ª', note: 'B2', midi: 47 },
      { label: '3ª', note: 'E3', midi: 52 },
      { label: '2ª', note: 'G#3', midi: 56 },
      { label: '1ª', note: 'C#4', midi: 61 },
    ]),
  },
  {
    id: 'guitar-c-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En C (C F Bb Eb G C)',
    description: 'Afinación completa 2 tonos abajo (C estándar), muy usada en metal pesado.',
    strings: makeStrings([
      { label: '6ª', note: 'C2', midi: 36 },
      { label: '5ª', note: 'F2', midi: 41 },
      { label: '4ª', note: 'Bb2', midi: 46 },
      { label: '3ª', note: 'Eb3', midi: 51 },
      { label: '2ª', note: 'G3', midi: 55 },
      { label: '1ª', note: 'C4', midi: 60 },
    ]),
  },
  {
    id: 'guitar-b-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En B (B E A D F# B)',
    description: 'Afinación barítono / 2.5 tonos abajo (B estándar).',
    strings: makeStrings([
      { label: '6ª', note: 'B1', midi: 35 },
      { label: '5ª', note: 'E2', midi: 40 },
      { label: '4ª', note: 'A2', midi: 45 },
      { label: '3ª', note: 'D3', midi: 50 },
      { label: '2ª', note: 'F#3', midi: 54 },
      { label: '1ª', note: 'B3', midi: 59 },
    ]),
  },
  {
    id: 'guitar-bb-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En Bb / A# (Bb Eb Ab Db F Bb)',
    description: 'Afinación grave en Bb (3 tonos abajo).',
    strings: makeStrings([
      { label: '6ª', note: 'Bb1', midi: 34 },
      { label: '5ª', note: 'Eb2', midi: 39 },
      { label: '4ª', note: 'Ab2', midi: 44 },
      { label: '3ª', note: 'Db3', midi: 49 },
      { label: '2ª', note: 'F3', midi: 53 },
      { label: '1ª', note: 'Bb3', midi: 58 },
    ]),
  },
  {
    id: 'guitar-a-standard',
    instrument: 'guitar',
    name: '6 cuerdas · En A (A D G C E A)',
    description: 'Afinación grave completa en A (3.5 tonos abajo).',
    strings: makeStrings([
      { label: '6ª', note: 'A1', midi: 33 },
      { label: '5ª', note: 'D2', midi: 38 },
      { label: '4ª', note: 'G2', midi: 43 },
      { label: '3ª', note: 'C3', midi: 48 },
      { label: '2ª', note: 'E3', midi: 52 },
      { label: '1ª', note: 'A3', midi: 57 },
    ]),
  },

  // ================= GUITARRA (7 CUERDAS / METAL) =================
  {
    id: 'guitar-7-standard',
    instrument: 'guitar',
    name: '7 cuerdas · Estándar (B E A D G B E)',
    description: '7 cuerdas estándar con 7ª cuerda grave en B1.',
    strings: makeStrings([
      { label: '7ª', note: 'B1', midi: 35 },
      { label: '6ª', note: 'E2', midi: 40 },
      { label: '5ª', note: 'A2', midi: 45 },
      { label: '4ª', note: 'D3', midi: 50 },
      { label: '3ª', note: 'G3', midi: 55 },
      { label: '2ª', note: 'B3', midi: 59 },
      { label: '1ª', note: 'E4', midi: 64 },
    ]),
  },
  {
    id: 'guitar-7-drop-a',
    instrument: 'guitar',
    name: '7 cuerdas · Drop A (A E A D G B E)',
    description: '7ª cuerda en A1 manteniendo las 6 superiores en estándar.',
    strings: makeStrings([
      { label: '7ª', note: 'A1', midi: 33 },
      { label: '6ª', note: 'E2', midi: 40 },
      { label: '5ª', note: 'A2', midi: 45 },
      { label: '4ª', note: 'D3', midi: 50 },
      { label: '3ª', note: 'G3', midi: 55 },
      { label: '2ª', note: 'B3', midi: 59 },
      { label: '1ª', note: 'E4', midi: 64 },
    ]),
  },
  {
    id: 'guitar-7-in-d',
    instrument: 'guitar',
    name: '7 cuerdas · En D (A D G C F A D)',
    description: '7 cuerdas con todo el set un tono abajo (D en 1ª, A1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'A1', midi: 33 },
      { label: '6ª', note: 'D2', midi: 38 },
      { label: '5ª', note: 'G2', midi: 43 },
      { label: '4ª', note: 'C3', midi: 48 },
      { label: '3ª', note: 'F3', midi: 53 },
      { label: '2ª', note: 'A3', midi: 57 },
      { label: '1ª', note: 'D4', midi: 62 },
    ]),
  },
  {
    id: 'guitar-7-in-csharp',
    instrument: 'guitar',
    name: '7 cuerdas · En C# (G# C# F# B E G# C#)',
    description: '7 cuerdas 1.5 tonos abajo (C# en 1ª, G#1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'G#1', midi: 32 },
      { label: '6ª', note: 'C#2', midi: 37 },
      { label: '5ª', note: 'F#2', midi: 42 },
      { label: '4ª', note: 'B2', midi: 47 },
      { label: '3ª', note: 'E3', midi: 52 },
      { label: '2ª', note: 'G#3', midi: 56 },
      { label: '1ª', note: 'C#4', midi: 61 },
    ]),
  },
  {
    id: 'guitar-7-in-c',
    instrument: 'guitar',
    name: '7 cuerdas · En C (G C F Bb Eb G C)',
    description: '7 cuerdas 2 tonos abajo (C en 1ª, G1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'G1', midi: 31 },
      { label: '6ª', note: 'C2', midi: 36 },
      { label: '5ª', note: 'F2', midi: 41 },
      { label: '4ª', note: 'Bb2', midi: 46 },
      { label: '3ª', note: 'Eb3', midi: 51 },
      { label: '2ª', note: 'G3', midi: 55 },
      { label: '1ª', note: 'C4', midi: 60 },
    ]),
  },
  {
    id: 'guitar-7-in-b',
    instrument: 'guitar',
    name: '7 cuerdas · En B (F# B E A D F# B)',
    description: '7 cuerdas 2.5 tonos abajo (B en 1ª, F#1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'F#1', midi: 30 },
      { label: '6ª', note: 'B1', midi: 35 },
      { label: '5ª', note: 'E2', midi: 40 },
      { label: '4ª', note: 'A2', midi: 45 },
      { label: '3ª', note: 'D3', midi: 50 },
      { label: '2ª', note: 'F#3', midi: 54 },
      { label: '1ª', note: 'B3', midi: 59 },
    ]),
  },
  {
    id: 'guitar-7-in-bb',
    instrument: 'guitar',
    name: '7 cuerdas · En Bb (F Bb Eb Ab Db F Bb)',
    description: '7 cuerdas 3 tonos abajo (Bb en 1ª, F1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'F1', midi: 29 },
      { label: '6ª', note: 'Bb1', midi: 34 },
      { label: '5ª', note: 'Eb2', midi: 39 },
      { label: '4ª', note: 'Ab2', midi: 44 },
      { label: '3ª', note: 'Db3', midi: 49 },
      { label: '2ª', note: 'F3', midi: 53 },
      { label: '1ª', note: 'Bb3', midi: 58 },
    ]),
  },
  {
    id: 'guitar-7-in-a',
    instrument: 'guitar',
    name: '7 cuerdas · En A (E A D G C E A)',
    description: '7 cuerdas 3.5 tonos abajo (A en 1ª, E1 en 7ª).',
    strings: makeStrings([
      { label: '7ª', note: 'E1', midi: 28 },
      { label: '6ª', note: 'A1', midi: 33 },
      { label: '5ª', note: 'D2', midi: 38 },
      { label: '4ª', note: 'G2', midi: 43 },
      { label: '3ª', note: 'C3', midi: 48 },
      { label: '2ª', note: 'E3', midi: 52 },
      { label: '1ª', note: 'A3', midi: 57 },
    ]),
  },

  // ================= BAJO =================
  {
    id: 'bass-4-standard',
    instrument: 'bass',
    name: '4 cuerdas · Estándar (E A D G)',
    description: 'Afinación estándar de bajo eléctrico.',
    strings: makeStrings([
      { label: '4ª', note: 'E1', midi: 28 },
      { label: '3ª', note: 'A1', midi: 33 },
      { label: '2ª', note: 'D2', midi: 38 },
      { label: '1ª', note: 'G2', midi: 43 },
    ]),
  },
  {
    id: 'bass-4-drop-d',
    instrument: 'bass',
    name: '4 cuerdas · Drop D (D A D G)',
    description: '4ª cuerda hasta D1.',
    strings: makeStrings([
      { label: '4ª', note: 'D1', midi: 26 },
      { label: '3ª', note: 'A1', midi: 33 },
      { label: '2ª', note: 'D2', midi: 38 },
      { label: '1ª', note: 'G2', midi: 43 },
    ]),
  },
  {
    id: 'bass-4-in-d',
    instrument: 'bass',
    name: '4 cuerdas · En D (D G C F)',
    description: 'Bajo un tono abajo (D estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'D1', midi: 26 },
      { label: '3ª', note: 'G1', midi: 31 },
      { label: '2ª', note: 'C2', midi: 36 },
      { label: '1ª', note: 'F2', midi: 41 },
    ]),
  },
  {
    id: 'bass-4-in-csharp',
    instrument: 'bass',
    name: '4 cuerdas · En C# (C# F# B E)',
    description: 'Bajo 1.5 tonos abajo (C# estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'C#1', midi: 25 },
      { label: '3ª', note: 'F#1', midi: 30 },
      { label: '2ª', note: 'B1', midi: 35 },
      { label: '1ª', note: 'E2', midi: 40 },
    ]),
  },
  {
    id: 'bass-4-in-c',
    instrument: 'bass',
    name: '4 cuerdas · En C (C F Bb Eb)',
    description: 'Bajo 2 tonos abajo (C estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'C1', midi: 24 },
      { label: '3ª', note: 'F1', midi: 29 },
      { label: '2ª', note: 'Bb1', midi: 34 },
      { label: '1ª', note: 'Eb2', midi: 39 },
    ]),
  },
  {
    id: 'bass-4-in-b',
    instrument: 'bass',
    name: '4 cuerdas · En B (B E A D)',
    description: 'Bajo 2.5 tonos abajo (B estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'B0', midi: 23 },
      { label: '3ª', note: 'E1', midi: 28 },
      { label: '2ª', note: 'A1', midi: 33 },
      { label: '1ª', note: 'D2', midi: 38 },
    ]),
  },
  {
    id: 'bass-4-in-bb',
    instrument: 'bass',
    name: '4 cuerdas · En Bb (Bb Eb Ab Db)',
    description: 'Bajo 3 tonos abajo (Bb estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'Bb0', midi: 22 },
      { label: '3ª', note: 'Eb1', midi: 27 },
      { label: '2ª', note: 'Ab1', midi: 32 },
      { label: '1ª', note: 'Db2', midi: 37 },
    ]),
  },
  {
    id: 'bass-4-in-a',
    instrument: 'bass',
    name: '4 cuerdas · En A (A D G C)',
    description: 'Bajo 3.5 tonos abajo (A estándar).',
    strings: makeStrings([
      { label: '4ª', note: 'A0', midi: 21 },
      { label: '3ª', note: 'D1', midi: 26 },
      { label: '2ª', note: 'G1', midi: 31 },
      { label: '1ª', note: 'C2', midi: 36 },
    ]),
  },
  {
    id: 'bass-5-standard',
    instrument: 'bass',
    name: '5 cuerdas · Estándar (B E A D G)',
    description: '5 cuerdas estándar con 5ª cuerda grave en B0.',
    strings: makeStrings([
      { label: '5ª', note: 'B0', midi: 23 },
      { label: '4ª', note: 'E1', midi: 28 },
      { label: '3ª', note: 'A1', midi: 33 },
      { label: '2ª', note: 'D2', midi: 38 },
      { label: '1ª', note: 'G2', midi: 43 },
    ]),
  },
];