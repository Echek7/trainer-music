import type { NoteName } from './music';
import type { TimeSignature } from './rhythm';

export type ChordQualityId =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '6'
  | 'm6'
  | 'add9'
  | 'madd9'
  | '6_9'
  | 'maj7'
  | 'dom7'
  | 'min7'
  | 'm7b5'
  | 'dim7'
  | 'minMaj7'
  | '7sus4'
  | 'augMaj7'
  | '7b5'
  | '7#5'
  | 'maj9'
  | '9'
  | 'min9'
  | 'maj13'
  | '13'
  | 'min11'
  | '7alt'
  | '7b9'
  | '7#9'
  | '7b13';

export type ChordCategory =
  | 'triad'
  | 'sixth_add'
  | 'seventh'
  | 'extended'
  | 'altered';

export type HarmonicFunction =
  | 'tonic'
  | 'subdominant'
  | 'dominant'
  | 'secondary_dominant'
  | 'modal_color'
  | 'passing_diminished';

export interface ChordDefinition {
  id: ChordQualityId;
  symbol: string;
  name: string;
  category: ChordCategory;
  intervals: number[];
  chordTones: string[];
  availableTensions: string[];
  avoidOrCautionNotes?: string[];
  typicalFunctions: HarmonicFunction[];
}

export interface HarmonyChordEvent {
  id: string;
  root: NoteName;
  quality: ChordQualityId;
  beats: number;
  beatOffset: number;
  bassNote?: NoteName;
  romanNumeral?: string;
}

export interface HarmonyChartMeasure {
  measureNumber: number;
  chords: HarmonyChordEvent[];
  sectionLabel?: string;
}

export interface HarmonyChordChart {
  id: string;
  title: string;
  subtitle?: string;
  timeSignature: TimeSignature;
  defaultBpm: number;
  keyRoot?: NoteName;
  styleTag?: string;
  measures: HarmonyChartMeasure[];
}

export type HarmonicSuggestionKind =
  | 'scale_mode'
  | 'pentatonic'
  | 'upper_structure';

export interface HarmonicSuggestion {
  id: string;
  kind: HarmonicSuggestionKind;
  label: string;
  root: NoteName;
  intervals: number[];
  degreeLabels: string[];
  colorSummary: string;
  relationshipNote?: string;
}

export interface ResolvedHarmonyChordTone {
  note: NoteName;
  semitone: number;
  intervalSemitones: number;
  degreeLabel: string;
  isChordTone: boolean;
}

export interface ActiveChartPlaybackState {
  measureIndex: number;
  chordIndexInMeasure: number;
  activeChord: HarmonyChordEvent | null;
  beatInMeasure: number;
}

export interface ChartPlaybackOptions {
  bpm: number;
  timeSignature: TimeSignature;
  metronomeEnabled: boolean;
  loopEnabled: boolean;
  chordAudioEnabled: boolean;
}