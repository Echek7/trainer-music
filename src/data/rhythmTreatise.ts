import type { RhythmEvent, TimeSignature } from '../types';
import { makeRhythmEvent, RHYTHM_FIGURE_CATALOG } from './rhythms';

export type TreatiseBookId = 'I' | 'II' | 'III' | 'IV' | 'V';

export interface TreatiseItem {
  id: string;
  book: TreatiseBookId;
  section: string;
  title: string;
  /** Fractional value relative to a whole note (`1`). */
  wholeFraction: string;
  /** Duration in quarter-note beats for simple meters (`quarter = 1`), or note on compound pulse. */
  simpleBeatsLabel: string;
  /** Spoken/clapped counting guide. */
  countGuide: string;
  /** Friendly, rigorous explanation suitable for beginners, children, or older learners. */
  explanation: string;
  /** Default time signature for single-item preview/playback. */
  timeSignature: TimeSignature;
  /** Compatible time signatures for filtering and multi-system practice. */
  compatibleTimeSignatures: TimeSignature[];
  /** Rhythmic events ready for RhythmNotation and the existing audio scheduler. */
  events: RhythmEvent[];
}

export interface TreatiseBookMeta {
  id: TreatiseBookId;
  roman: string;
  title: string;
  subtitle: string;
  summary: string;
}

export const TREATISE_BOOKS: TreatiseBookMeta[] = [
  {
    id: 'I',
    roman: 'Libro I',
    title: 'Unidades de pulso y silencios simples',
    subtitle: 'Redonda, blanca y negra sin puntillo',
    summary:
      'Establece la relación entre el pulso parejo, el valor fraccionario respecto a la redonda (1, 1/2, 1/4) y la duración en pulsos simples (negra = 1), junto con sus silencios equivalentes.',
  },
  {
    id: 'II',
    roman: 'Libro II',
    title: 'Primera subdivisión: Corcheas',
    subtitle: 'División binaria del pulso (1/8 / 1/2 pulso)',
    summary:
      'Divide cada pulso de negra en dos partes iguales y recorre sistemáticamente las combinaciones de corchea y silencio de corchea antes de pasar a figuras menores o puntillos.',
  },
  {
    id: 'III',
    roman: 'Libro III',
    title: 'Segunda subdivisión: Semicorcheas',
    subtitle: 'División cuaternaria del pulso (1/16 / 1/4 pulso)',
    summary:
      'Divide cada pulso en cuatro semicorcheas y trabaja de forma ordenada las combinaciones con silencios y corcheas dentro del pulso y en encadenamientos.',
  },
  {
    id: 'IV',
    roman: 'Libro IV',
    title: 'Regla del puntillo y ligaduras',
    subtitle: '+1/2 del valor en notas y silencios, y prolongación',
    summary:
      'Aplica la regla del puntillo (+50% del valor propio) a notas y silencios, trabaja células características con puntillo y estudia las ligaduras de prolongación.',
  },
  {
    id: 'V',
    roman: 'Libro V',
    title: 'División ternaria: Tresillos y 6/8',
    subtitle: 'Tresillos de corchea y negra, y compás compuesto',
    summary:
      'Aborda los tresillos en compás simple y el compás compuesto 6/8 organizado en dos pulsos compuestos de negra con puntillo (3 corcheas por pulso).',
  },
];

function ev(
  figure: Parameters<typeof makeRhythmEvent>[0],
  opts?: {
    accent?: boolean;
    tiedToNext?: boolean;
    tupletId?: string;
    tupletLabel?: string;
    durationBeats?: number;
  },
): RhythmEvent {
  const base = makeRhythmEvent(figure, opts?.accent ?? false);
  return {
    ...base,
    ...(opts?.durationBeats !== undefined
      ? { durationBeats: opts.durationBeats }
      : {}),
    ...(opts?.tiedToNext ? { tiedToNext: true } : {}),
    ...(opts?.tupletId
      ? { tupletId: opts.tupletId, tupletLabel: opts.tupletLabel ?? '3' }
      : {}),
  };
}

function item(params: TreatiseItem): TreatiseItem {
  return params;
}

export const RHYTHM_TREATISE_CATALOG: TreatiseItem[] = [
  // ============================================================================
  // LIBRO I — UNIDADES DE PULSO Y SILENCIOS SIMPLES (SIN PUNTILLO)
  // ============================================================================
  item({
    id: 'b1-whole-note',
    book: 'I',
    section: 'I.1 Redonda y silencio de redonda',
    title: 'Redonda',
    wholeFraction: '1',
    simpleBeatsLabel: '4 pulsos',
    countGuide: '1 — 2 — 3 — 4',
    explanation:
      'Vale 1 unidad entera (la referencia de fracción). En 4/4 ocupa los 4 pulsos del compás con un solo ataque en el 1 y sostén continuo.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('whole', { accent: true })],
  }),
  item({
    id: 'b1-whole-rest',
    book: 'I',
    section: 'I.1 Redonda y silencio de redonda',
    title: 'Silencio de redonda',
    wholeFraction: '1',
    simpleBeatsLabel: '4 pulsos (silencio)',
    countGuide: '(1 — 2 — 3 — 4)',
    explanation:
      'Equivale a 4 pulsos de silencio en 4/4. Se sigue contando por dentro sin golpear ni cantar.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('whole_rest')],
  }),
  item({
    id: 'b1-half-pair',
    book: 'I',
    section: 'I.2 Blanca y silencio de blanca',
    title: 'Blanca + Blanca',
    wholeFraction: '1/2 + 1/2',
    simpleBeatsLabel: '2 + 2 pulsos',
    countGuide: '1 — 2 · 3 — 4',
    explanation:
      'Cada blanca vale 1/2 de la redonda (2 pulsos en compás simple). En 4/4 entran dos blancas: una en el pulso 1 y otra en el pulso 3.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('half', { accent: true }), ev('half')],
  }),
  item({
    id: 'b1-half-rest-then-half',
    book: 'I',
    section: 'I.2 Blanca y silencio de blanca',
    title: 'Silencio de blanca + Blanca',
    wholeFraction: '1/2 + 1/2',
    simpleBeatsLabel: '2 + 2 pulsos',
    countGuide: '(1 — 2) · 3 — 4',
    explanation:
      'Los dos primeros pulsos se mantienen en silencio (silencio de blanca) y la nota blanca entra limpia en el pulso 3.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('half_rest'), ev('half', { accent: true })],
  }),
  item({
    id: 'b1-half-then-half-rest',
    book: 'I',
    section: 'I.2 Blanca y silencio de blanca',
    title: 'Blanca + Silencio de blanca',
    wholeFraction: '1/2 + 1/2',
    simpleBeatsLabel: '2 + 2 pulsos',
    countGuide: '1 — 2 · (3 — 4)',
    explanation:
      'La blanca ataca en el pulso 1 y sostiene hasta el 2; los pulsos 3 y 4 quedan en silencio sin apurar el compás.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('half', { accent: true }), ev('half_rest')],
  }),
  item({
    id: 'b1-half-rest-pair',
    book: 'I',
    section: 'I.2 Blanca y silencio de blanca',
    title: 'Silencio de blanca + Silencio de blanca',
    wholeFraction: '1/2 + 1/2',
    simpleBeatsLabel: '2 + 2 pulsos',
    countGuide: '(1 — 2) · (3 — 4)',
    explanation:
      'Dos mitades de compás en silencio sumando 4 pulsos en 4/4. Sirve para afirmar el pulso interno sin sonido.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('half_rest'), ev('half_rest')],
  }),
  item({
    id: 'b1-quarter-four',
    book: 'I',
    section: 'I.3 Negra y silencio de negra',
    title: 'Cuatro negras (pulso parejo)',
    wholeFraction: '1/4 × 4',
    simpleBeatsLabel: '1 pulso cada una',
    countGuide: '1 · 2 · 3 · 4',
    explanation:
      'Cada negra vale 1/4 de la redonda y equivale a 1 pulso en compás simple. Un golpe por cada clic del metrónomo.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('quarter', { accent: true }),
      ev('quarter'),
      ev('quarter'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b1-quarter-rest-beat2',
    book: 'I',
    section: 'I.3 Negra y silencio de negra',
    title: 'Negra · Silencio de negra · Negra · Negra',
    wholeFraction: '1/4 × 4',
    simpleBeatsLabel: '1 pulso cada evento',
    countGuide: '1 · (2) · 3 · 4',
    explanation:
      'Golpeas en 1, callas en 2 sin perder el conteo interno, y vuelves a golpear en 3 y 4.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [
      ev('quarter', { accent: true }),
      ev('quarter_rest'),
      ev('quarter'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b1-quarter-rest-beat3',
    book: 'I',
    section: 'I.3 Negra y silencio de negra',
    title: 'Negra · Negra · Silencio de negra · Negra',
    wholeFraction: '1/4 × 4',
    simpleBeatsLabel: '1 pulso cada evento',
    countGuide: '1 · 2 · (3) · 4',
    explanation:
      'Marca 1 y 2, deja el pulso 3 en silencio y remata en 4.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [
      ev('quarter', { accent: true }),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b1-quarter-rest-beat4',
    book: 'I',
    section: 'I.3 Negra y silencio de negra',
    title: 'Negra · Negra · Negra · Silencio de negra',
    wholeFraction: '1/4 × 4',
    simpleBeatsLabel: '1 pulso cada evento',
    countGuide: '1 · 2 · 3 · (4)',
    explanation:
      'Tres golpes seguidos en 1, 2 y 3, cortando en el 4 sin adelantar el siguiente compás.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [
      ev('quarter', { accent: true }),
      ev('quarter'),
      ev('quarter'),
      ev('quarter_rest'),
    ],
  }),
  item({
    id: 'b1-quarter-offbeats',
    book: 'I',
    section: 'I.3 Negra y silencio de negra',
    title: 'Silencio · Negra · Silencio · Negra',
    wholeFraction: '1/4 × 4',
    simpleBeatsLabel: '1 pulso cada evento',
    countGuide: '(1) · 2 · (3) · 4',
    explanation:
      'El sonido aparece en los pulsos 2 y 4 mientras los pulsos 1 y 3 se cuentan en silencio.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['2/4', '4/4'],
    events: [
      ev('quarter_rest'),
      ev('quarter'),
      ev('quarter_rest'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b1-mix-half-two-quarters',
    book: 'I',
    section: 'I.4 Combinaciones simples sin puntillo',
    title: 'Blanca + Negra + Negra',
    wholeFraction: '1/2 + 1/4 + 1/4',
    simpleBeatsLabel: '2 + 1 + 1 pulsos',
    countGuide: '1 — 2 · 3 · 4',
    explanation:
      'Combina dos pulsos sostenidos (blanca en 1–2) con dos pulsos articulados (negras en 3 y 4).',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('half', { accent: true }), ev('quarter'), ev('quarter')],
  }),
  item({
    id: 'b1-mix-two-quarters-half',
    book: 'I',
    section: 'I.4 Combinaciones simples sin puntillo',
    title: 'Negra + Negra + Blanca',
    wholeFraction: '1/4 + 1/4 + 1/2',
    simpleBeatsLabel: '1 + 1 + 2 pulsos',
    countGuide: '1 · 2 · 3 — 4',
    explanation:
      'Dos pulsos cortos (1 y 2) conducen a una blanca que sostiene los pulsos 3 y 4.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('quarter', { accent: true }), ev('quarter'), ev('half')],
  }),
  item({
    id: 'b1-mix-quarter-half-quarter',
    book: 'I',
    section: 'I.4 Combinaciones simples sin puntillo',
    title: 'Negra + Blanca + Negra',
    wholeFraction: '1/4 + 1/2 + 1/4',
    simpleBeatsLabel: '1 + 2 + 1 pulsos',
    countGuide: '1 · 2 — 3 · 4',
    explanation:
      'La blanca empieza en el pulso 2 y cruza hacia el 3, exigiendo mantener el pulso 3 por dentro antes de golpear en 4.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['4/4'],
    events: [ev('quarter', { accent: true }), ev('half'), ev('quarter')],
  }),

  // ============================================================================
  // LIBRO II — PRIMERA SUBDIVISIÓN: CORCHEAS (1/8 / 1/2 PULSO EN COMPÁS SIMPLE)
  // ============================================================================
  item({
    id: 'b2-two-eighths',
    book: 'II',
    section: 'II.1 Pulso de dos corcheas',
    title: 'Dos corcheas en un pulso',
    wholeFraction: '1/8 + 1/8',
    simpleBeatsLabel: '1/2 + 1/2 pulso',
    countGuide: '1 · y',
    explanation:
      'Cada corchea vale 1/8 de la redonda (medio pulso de negra). Dos corcheas llenan un pulso en dos mitades iguales.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b2-eighth-rest-then-eighth',
    book: 'II',
    section: 'II.1 Pulso de dos corcheas',
    title: 'Silencio de corchea + Corchea (contratiempo)',
    wholeFraction: '1/8 + 1/8',
    simpleBeatsLabel: '1/2 + 1/2 pulso',
    countGuide: '(1) · y',
    explanation:
      'La primera mitad del pulso queda en silencio y la corchea suena en la segunda mitad ("y"), generando un apoyo ligero a contratiempo.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [ev('eighth_rest'), ev('eighth'), ev('quarter')],
  }),
  item({
    id: 'b2-eighth-then-eighth-rest',
    book: 'II',
    section: 'II.1 Pulso de dos corcheas',
    title: 'Corchea + Silencio de corchea',
    wholeFraction: '1/8 + 1/8',
    simpleBeatsLabel: '1/2 + 1/2 pulso',
    countGuide: '1 · (y)',
    explanation:
      'La corchea suena en el inicio del pulso y la segunda mitad queda en silencio antes del siguiente tiempo.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth_rest'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b2-eighth-rest-pair',
    book: 'II',
    section: 'II.1 Pulso de dos corcheas',
    title: 'Silencio de corchea + Silencio de corchea',
    wholeFraction: '1/8 + 1/8',
    simpleBeatsLabel: '1/2 + 1/2 pulso',
    countGuide: '(1 · y)',
    explanation:
      'Un pulso entero en silencio dividido en dos mitades de corchea.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [ev('eighth_rest'), ev('eighth_rest'), ev('quarter')],
  }),
  item({
    id: 'b2-chain-eighths-quarters',
    book: 'II',
    section: 'II.2 Encadenamiento de corcheas y negras',
    title: 'Corcheas · Negra · Corcheas · Negra',
    wholeFraction: '1/8·1/8 + 1/4 + 1/8·1/8 + 1/4',
    simpleBeatsLabel: '1 + 1 + 1 + 1 pulso',
    countGuide: '1 · y · 2 · 3 · y · 4',
    explanation:
      'Alterna pulsos subdivididos en dos corcheas con pulsos de negra sin perder la velocidad del metrónomo.',
    timeSignature: '4/4',
    compatibleTimeSignatures: ['2/4', '4/4'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('quarter'),
      ev('eighth'),
      ev('eighth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b2-chain-sync-eighths',
    book: 'II',
    section: 'II.2 Encadenamiento de corcheas y negras',
    title: 'Corchea · Negra · Corchea',
    wholeFraction: '1/8 + 1/4 + 1/8',
    simpleBeatsLabel: '1/2 + 1 + 1/2 pulso',
    countGuide: '1 · y (2) · y',
    explanation:
      'La negra empieza en la segunda mitad del primer pulso y cruza hasta la primera mitad del segundo, desplazando el apoyo.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [ev('eighth', { accent: true }), ev('quarter'), ev('eighth')],
  }),

  // ============================================================================
  // LIBRO III — SEGUNDA SUBDIVISIÓN: SEMICORCHEAS (1/16 / 1/4 PULSO)
  // ============================================================================
  item({
    id: 'b3-four-sixteenths',
    book: 'III',
    section: 'III.1 Cuatro semicorcheas y silencios en 1 pulso',
    title: 'Cuatro semicorcheas (1 · e · y · a)',
    wholeFraction: '1/16 × 4',
    simpleBeatsLabel: '1/4 × 4 (1 pulso)',
    countGuide: '1 · e · y · a',
    explanation:
      'Cada semicorchea vale 1/16 de la redonda (1/4 de pulso). Caben 4 iguales dentro de un solo clic del metrónomo.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-s-rest-1',
    book: 'III',
    section: 'III.1 Cuatro semicorcheas y silencios en 1 pulso',
    title: 'Silencio de semicorchea + 3 semicorcheas',
    wholeFraction: '1/16 × 4',
    simpleBeatsLabel: '1/4 × 4 (1 pulso)',
    countGuide: '(1) · e · y · a',
    explanation:
      'Callas el inicio exacto del pulso (1) y entras en la segunda semicorchea (e), sosteniendo hasta completar las cuatro.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth_rest'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-s-rest-2',
    book: 'III',
    section: 'III.1 Cuatro semicorcheas y silencios en 1 pulso',
    title: 'Semicorchea + Silencio + 2 semicorcheas',
    wholeFraction: '1/16 × 4',
    simpleBeatsLabel: '1/4 × 4 (1 pulso)',
    countGuide: '1 · (e) · y · a',
    explanation:
      'Golpeas en 1, callas la segunda semicorchea (e) y reanudas en y · a.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('sixteenth_rest'),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-s-rest-3',
    book: 'III',
    section: 'III.1 Cuatro semicorcheas y silencios en 1 pulso',
    title: '2 semicorcheas + Silencio + Semicorchea',
    wholeFraction: '1/16 × 4',
    simpleBeatsLabel: '1/4 × 4 (1 pulso)',
    countGuide: '1 · e · (y) · a',
    explanation:
      'Dos golpes rápidos al inicio (1 · e), silencio en la tercera semicorchea (y) y golpe final en a.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('sixteenth'),
      ev('sixteenth_rest'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-s-rest-4',
    book: 'III',
    section: 'III.1 Cuatro semicorcheas y silencios en 1 pulso',
    title: '3 semicorcheas + Silencio de semicorchea',
    wholeFraction: '1/16 × 4',
    simpleBeatsLabel: '1/4 × 4 (1 pulso)',
    countGuide: '1 · e · y · (a)',
    explanation:
      'Tres golpes al principio del pulso (1 · e · y) y corte limpio en la cuarta semicorchea (a).',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('sixteenth_rest'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-eighth-two-sixteenths',
    book: 'III',
    section: 'III.2 Células mixtas de corchea y semicorchea',
    title: 'Corchea + Dos semicorcheas',
    wholeFraction: '1/8 + 1/16 + 1/16',
    simpleBeatsLabel: '1/2 + 1/4 + 1/4 (1 pulso)',
    countGuide: '1 — e · y · a',
    explanation:
      'La corchea ocupa la primera mitad del pulso (dos semicorcheas) y las dos semicorcheas van rápidas en la segunda mitad.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('eighth', { accent: true }),
      ev('sixteenth'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-two-sixteenths-eighth',
    book: 'III',
    section: 'III.2 Células mixtas de corchea y semicorchea',
    title: 'Dos semicorcheas + Corchea',
    wholeFraction: '1/16 + 1/16 + 1/8',
    simpleBeatsLabel: '1/4 + 1/4 + 1/2 (1 pulso)',
    countGuide: '1 · e · y — a',
    explanation:
      'Dos semicorcheas rápidas al principio del pulso seguidas de una corchea que ocupa la segunda mitad.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('sixteenth'),
      ev('eighth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b3-sixteenth-eighth-sixteenth',
    book: 'III',
    section: 'III.2 Células mixtas de corchea y semicorchea',
    title: 'Semicorchea + Corchea + Semicorchea',
    wholeFraction: '1/16 + 1/8 + 1/16',
    simpleBeatsLabel: '1/4 + 1/2 + 1/4 (1 pulso)',
    countGuide: '1 · e — y · a',
    explanation:
      'Ataque en el inicio del pulso, corchea central sostenida en el medio y semicorchea al final del pulso sin perder el beat.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('eighth'),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),

  // ============================================================================
  // LIBRO IV — REGLA DEL PUNTILLO Y LIGADURAS DE PROLONGACIÓN
  // ============================================================================
  item({
    id: 'b4-dotted-half',
    book: 'IV',
    section: 'IV.1 Regla del puntillo (notas y silencios)',
    title: 'Blanca con puntillo',
    wholeFraction: '3/4 (1/2 + 1/4)',
    simpleBeatsLabel: '3 pulsos (2 + 1)',
    countGuide: '1 — 2 — 3',
    explanation:
      'El puntillo suma la mitad de la blanca (1 pulso), dando 3 pulsos en total. Llena un compás de 3/4.',
    timeSignature: '3/4',
    compatibleTimeSignatures: ['3/4', '4/4'],
    events: [ev('dotted_half', { accent: true })],
  }),
  item({
    id: 'b4-dotted-half-rest',
    book: 'IV',
    section: 'IV.1 Regla del puntillo (notas y silencios)',
    title: 'Silencio de blanca con puntillo',
    wholeFraction: '3/4 (1/2 + 1/4)',
    simpleBeatsLabel: '3 pulsos (silencio)',
    countGuide: '(1 — 2 — 3)',
    explanation:
      'Aplica la misma regla del puntillo a los silencios: 2 pulsos del silencio de blanca + 1 pulso = 3 pulsos en silencio.',
    timeSignature: '3/4',
    compatibleTimeSignatures: ['3/4', '4/4'],
    events: [ev('dotted_half_rest')],
  }),
  item({
    id: 'b4-dotted-quarter',
    book: 'IV',
    section: 'IV.1 Regla del puntillo (notas y silencios)',
    title: 'Negra con puntillo',
    wholeFraction: '3/8 (1/4 + 1/8)',
    simpleBeatsLabel: '1.5 pulsos (1 + 0.5)',
    countGuide: '1 — 2 · (y)',
    explanation:
      'La negra (1 pulso) más su mitad (0.5 pulsos) equivale a 1.5 pulsos en compás simple (o a 1 pulso compuesto de 3 corcheas en 6/8).',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4', '6/8'],
    events: [ev('dotted_quarter', { accent: true }), ev('eighth')],
  }),
  item({
    id: 'b4-dotted-quarter-rest',
    book: 'IV',
    section: 'IV.1 Regla del puntillo (notas y silencios)',
    title: 'Silencio de negra con puntillo',
    wholeFraction: '3/8 (1/4 + 1/8)',
    simpleBeatsLabel: '1.5 pulsos (silencio)',
    countGuide: '(1 — 2 · y)',
    explanation:
      'Silencio de negra (1 pulso) más su mitad (0.5 pulsos) = 1.5 pulsos en silencio en compás simple.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [ev('dotted_quarter_rest'), ev('eighth')],
  }),
  item({
    id: 'b4-dotted-eighth-sixteenth',
    book: 'IV',
    section: 'IV.2 Células características con puntillo',
    title: 'Corchea con puntillo + Semicorchea',
    wholeFraction: '3/16 + 1/16',
    simpleBeatsLabel: '3/4 + 1/4 (1 pulso)',
    countGuide: '1 — e — y · a',
    explanation:
      'La corchea con puntillo ocupa tres semicorcheas (3/4 de pulso) y la semicorchea entra justo en la cuarta parte del pulso.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('dotted_eighth', { accent: true }),
      ev('sixteenth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b4-sixteenth-dotted-eighth',
    book: 'IV',
    section: 'IV.2 Células características con puntillo',
    title: 'Semicorchea + Corchea con puntillo',
    wholeFraction: '1/16 + 3/16',
    simpleBeatsLabel: '1/4 + 3/4 (1 pulso)',
    countGuide: '1 · e — y — a',
    explanation:
      'Golpe breve en la primera semicorchea y sostenido de tres semicorcheas hasta el siguiente pulso.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('sixteenth', { accent: true }),
      ev('dotted_eighth'),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b4-tie-across-beat',
    book: 'IV',
    section: 'IV.3 Ligaduras de prolongación',
    title: 'Ligadura entre pulsos (síncopa simple)',
    wholeFraction: '1/8 + 1/8 (ligada) + 1/8 + 1/8',
    simpleBeatsLabel: '2 pulsos (prolongación)',
    countGuide: '1 · y — (2) · y',
    explanation:
      'La ligadura une dos notas de igual altura: no vuelves a golpear en el pulso 2, dejas sonar la nota ligada.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth', { tiedToNext: true }),
      ev('eighth'),
      ev('eighth'),
    ],
  }),

  // ============================================================================
  // LIBRO V — DIVISIÓN TERNARIA: TRESILLOS Y COMPÁS COMPUESTO (6/8)
  // ============================================================================
  item({
    id: 'b5-eighth-triplet',
    book: 'V',
    section: 'V.1 Tresillos en compás simple',
    title: 'Tresillo de corchea (3 en 1 pulso)',
    wholeFraction: '3 en el espacio de 1/4',
    simpleBeatsLabel: '3 notas en 1 pulso',
    countGuide: '1 · la · le',
    explanation:
      'Tres notas iguales repartidas en tres tercios parejos dentro de un solo pulso de negra.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('eighth', {
        accent: true,
        durationBeats: 1 / 3,
        tupletId: 't-8th-1',
        tupletLabel: '3',
      }),
      ev('eighth', {
        durationBeats: 1 / 3,
        tupletId: 't-8th-1',
        tupletLabel: '3',
      }),
      ev('eighth', {
        durationBeats: 1 / 3,
        tupletId: 't-8th-1',
        tupletLabel: '3',
      }),
      ev('quarter'),
    ],
  }),
  item({
    id: 'b5-quarter-then-eighth-triplet',
    book: 'V',
    section: 'V.1 Tresillos en compás simple',
    title: 'Negra + Tresillo de corchea',
    wholeFraction: '1/4 + (3 en 1/4)',
    simpleBeatsLabel: '1 pulso + 3 notas en 1 pulso',
    countGuide: '1 · 2 · la · le',
    explanation:
      'Pulso firme de negra en el tiempo 1 y división ternaria de tres corcheas en el tiempo 2.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('quarter', { accent: true }),
      ev('eighth', {
        accent: true,
        durationBeats: 1 / 3,
        tupletId: 't-8th-2',
        tupletLabel: '3',
      }),
      ev('eighth', {
        durationBeats: 1 / 3,
        tupletId: 't-8th-2',
        tupletLabel: '3',
      }),
      ev('eighth', {
        durationBeats: 1 / 3,
        tupletId: 't-8th-2',
        tupletLabel: '3',
      }),
    ],
  }),
  item({
    id: 'b5-quarter-triplet',
    book: 'V',
    section: 'V.1 Tresillos en compás simple',
    title: 'Tresillo de negra (3 en 2 pulsos)',
    wholeFraction: '3 en el espacio de 1/2',
    simpleBeatsLabel: '3 notas en 2 pulsos',
    countGuide: '1 ·· (2) ·· 3 ··',
    explanation:
      'Tres negras iguales ocupan el espacio de dos pulsos de negra; el golpe central cae entre los dos clics del metrónomo.',
    timeSignature: '2/4',
    compatibleTimeSignatures: ['2/4', '3/4', '4/4'],
    events: [
      ev('quarter', {
        accent: true,
        durationBeats: 2 / 3,
        tupletId: 't-qtr-1',
        tupletLabel: '3',
      }),
      ev('quarter', {
        durationBeats: 2 / 3,
        tupletId: 't-qtr-1',
        tupletLabel: '3',
      }),
      ev('quarter', {
        durationBeats: 2 / 3,
        tupletId: 't-qtr-1',
        tupletLabel: '3',
      }),
    ],
  }),
  item({
    id: 'b5-6-8-compound-pulse',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Dos pulsos compuestos (negra con puntillo)',
    wholeFraction: '3/8 + 3/8',
    simpleBeatsLabel: '2 pulsos compuestos (3+3 corcheas)',
    countGuide: '1 · la · le · 2 · la · le',
    explanation:
      'En 6/8 el pulso es la negra con puntillo (3 corcheas). Hay dos pulsos compuestos por compás, no seis pulsos iguales ni 1.5 pulsos simples.',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [
      ev('dotted_quarter', { accent: true }),
      ev('dotted_quarter', { accent: true }),
    ],
  }),
  item({
    id: 'b5-6-8-six-eighths',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Seis corcheas agrupadas en dos pulsos',
    wholeFraction: '1/8 × 6',
    simpleBeatsLabel: '2 grupos de 3 corcheas',
    countGuide: '1 · la · le · 2 · la · le',
    explanation:
      'Las seis corcheas se agrupan de tres en tres bajo cada pulso compuesto de negra con puntillo.',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('eighth'),
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('eighth'),
    ],
  }),
  item({
    id: 'b5-6-8-dotted-qtr-three-eighths',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Negra con puntillo + Tres corcheas',
    wholeFraction: '3/8 + (1/8 × 3)',
    simpleBeatsLabel: '2 pulsos compuestos (3 + 3 corcheas)',
    countGuide: '1 — la — le · 2 · la · le',
    explanation:
      'El primer pulso compuesto se sostiene con negra con puntillo y el segundo se subdivide en tres corcheas.',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [
      ev('dotted_quarter', { accent: true }),
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('eighth'),
    ],
  }),
  item({
    id: 'b5-6-8-three-eighths-dotted-qtr',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Tres corcheas + Negra con puntillo',
    wholeFraction: '(1/8 × 3) + 3/8',
    simpleBeatsLabel: '2 pulsos compuestos (3 + 3 corcheas)',
    countGuide: '1 · la · le · 2 — la — le',
    explanation:
      'Comienza con tres corcheas en el primer pulso compuesto y cierra con una negra con puntillo en el segundo.',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [
      ev('eighth', { accent: true }),
      ev('eighth'),
      ev('eighth'),
      ev('dotted_quarter', { accent: true }),
    ],
  }),
  item({
    id: 'b5-6-8-quarter-eighth-pair',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Negra + Corchea en cada pulso compuesto',
    wholeFraction: '(1/4 + 1/8) × 2',
    simpleBeatsLabel: '2 pulsos compuestos (2 + 1 corcheas)',
    countGuide: '1 — la · le · 2 — la · le',
    explanation:
      'Cada pulso compuesto de 6/8 se divide en negra (2 corcheas) más corchea (tercera corchea del grupo).',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [
      ev('quarter', { accent: true }),
      ev('eighth'),
      ev('quarter', { accent: true }),
      ev('eighth'),
    ],
  }),
  item({
    id: 'b5-6-8-dotted-quarter-rest-pulse',
    book: 'V',
    section: 'V.2 Compás compuesto 6/8',
    title: '6/8: Silencio de negra con puntillo + Negra con puntillo',
    wholeFraction: '3/8 + 3/8',
    simpleBeatsLabel: '1 pulso en silencio + 1 pulso',
    countGuide: '(1 · la · le) · 2 · la · le',
    explanation:
      'El silencio de negra con puntillo ocupa un pulso compuesto completo (3 corcheas de silencio) en 6/8.',
    timeSignature: '6/8',
    compatibleTimeSignatures: ['6/8'],
    events: [ev('dotted_quarter_rest'), ev('dotted_quarter', { accent: true })],
  }),
];

/** Utility to build a multi-measure sequence for the multi-system practice modal. */
export function buildMultiMeasureSequence(
  items: TreatiseItem[],
  measuresCount: number,
  quartersPerBar: number,
): RhythmEvent[] {
  if (items.length === 0 || measuresCount <= 0) return [];

  const result: RhythmEvent[] = [];

  for (let bar = 0; bar < measuresCount; bar += 1) {
    let beatsNeeded = quartersPerBar;
    let itemCursor = (bar * 2 + (bar % 3)) % items.length;
    let safety = 0;

    while (beatsNeeded > 1e-4 && safety < 24) {
      safety += 1;
      const candidate = items[itemCursor % items.length];
      itemCursor += 1;

      const candidateBeats = candidate.events.reduce(
        (acc, e) => acc + e.durationBeats,
        0,
      );

      if (candidateBeats <= beatsNeeded + 1e-4) {
        result.push(...candidate.events);
        beatsNeeded -= candidateBeats;
      } else if (beatsNeeded >= 1) {
        const fullQuarters = Math.floor(beatsNeeded + 1e-4);
        for (let q = 0; q < fullQuarters; q += 1) {
          result.push(
            ev('quarter', { accent: q === 0 && beatsNeeded === quartersPerBar }),
          );
        }
        beatsNeeded -= fullQuarters;
      } else {
        const restEighths = Math.max(1, Math.round(beatsNeeded / 0.5));
        for (let e = 0; e < restEighths; e += 1) {
          const fig = e === 0 && bar % 2 === 0 ? 'eighth' : 'eighth_rest';
          const meta = RHYTHM_FIGURE_CATALOG[fig];
          result.push({
            figure: fig,
            durationBeats: meta.durationBeats,
            isRest: meta.isRest,
          });
        }
        beatsNeeded = 0;
      }
    }
  }

  return result;
}