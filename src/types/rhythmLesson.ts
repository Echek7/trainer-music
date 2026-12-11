export type TimeSignatureId = '2/4' | '3/4' | '4/4' | '6/8';

export type MeterType = 'simple' | 'compound';

export type LessonStage =
  | 'subdivision-origin' // 1. De dónde nace y cómo se subdivide
  | 'names-counting'     // 2. Cómo se llaman y cómo se cuentan
  | 'rests-feel'         // 3. Cómo se escuchan y sienten los silencios
  | 'rhythm-cells';      // 4. Células, puntillos, compases y tresillos

export type RhythmFamily =
  | 'whole-to-sixteenth'
  | 'dots-and-long'
  | 'rests'
  | 'one-beat-cells'
  | 'triplets'
  | 'multi-beat-syncopation';

export type StepKind = 'hit' | 'rest' | 'tie';

export interface TimeSignatureSpec {
  id: TimeSignatureId;
  meterType: MeterType;
  beatsPerBar: number;       // 2, 3, 4 en simples; 2 pulsos compuestos en 6/8
  beatUnit: 'quarter' | 'dotted-quarter';
  subdivisionsPerBeat: number; // En 6/8: 3 corcheas por pulso compuesto
  summary: string;
}

export interface RhythmLessonItem {
  id: string;
  title: string;
  stage: LessonStage;
  family: RhythmFamily;
  beats: number;               // Duración en pulsos del compás activo
  subdivisionPerBeat: 1 | 2 | 3 | 4; // 3 para tresillos, 4 para base semicorchea
  steps: StepKind[];           // Longitud = beats * subdivisionPerBeat
  countingCue: string;         // Ej.: "1 - 2 - 3 - 4" o "1 · la · le"
  restCue?: string;            // Cómo sostener el pulso cuando hay silencio
  audioTip: string;            // Qué observar al escuchar con metrónomo
  compatibleMeters: TimeSignatureId[];
}