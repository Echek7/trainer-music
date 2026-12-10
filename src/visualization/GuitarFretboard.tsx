import { useMemo } from 'react';
import {
  getFretboardPositions,
  getGuitarPositionNotes,
} from '../data/scalesAndModes';
import type { NoteName } from '../types';

export type GuitarPositionOption = 'all' | number;

interface GuitarFretboardProps {
  root: NoteName;
  intervals: number[];
  scaleId?: string;
  position: GuitarPositionOption;
  /** Currently sounding MIDI note (or null when stopped). */
  activeMidi: number | null;
}

const STRING_LABELS = ['e', 'B', 'G', 'D', 'A', 'E']; // Top (1st) to Bottom (6th)
const INLAY_FRETS = new Set([3, 5, 7, 9, 12, 15]);

/**
 * Guitar-first dark-mode SVG fretboard renderer.
 * Supports 7-position (7-note scales/modes) and 5-position 2nps (pentatonic/blues) neck views
 * without CAGED labels, plus real-time active note and root highlighting.
 */
export function GuitarFretboard({
  root,
  intervals,
  scaleId,
  position,
  activeMidi,
}: GuitarFretboardProps) {
  const { positions, minFret, maxFret } = useMemo(() => {
    if (position === 'all') {
      return {
        positions: getFretboardPositions(root, intervals, 0, 15),
        minFret: 0,
        maxFret: 15,
      };
    }

    const boxNotes = getGuitarPositionNotes(root, intervals, position, scaleId);
    if (boxNotes.length === 0) {
      return { positions: [], minFret: 0, maxFret: 4 };
    }
    const frets = boxNotes.map((n) => n.fret);
    return {
      positions: boxNotes,
      minFret: Math.min(...frets),
      maxFret: Math.max(...frets),
    };
  }, [root, intervals, scaleId, position]);

  const hasExactMidiInView = useMemo(
    () => activeMidi !== null && positions.some((p) => p.midi === activeMidi),
    [activeMidi, positions],
  );

  const activeSemitone = activeMidi !== null ? activeMidi % 12 : null;

  const fretCount = maxFret - minFret + 1;
  const leftPad = 38;
  const rightPad = 20;
  const topPad = 24;
  const bottomPad = 30;
  const fretWidth = position === 'all' ? 48 : 74;
  const stringSpacing = 28;
  const width = leftPad + fretCount * fretWidth + rightPad;
  const height = topPad + 5 * stringSpacing + bottomPad;

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/90 p-3 sm:p-5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="min-w-full h-52 sm:h-60"
        style={{ width: `${width}px` }}
        role="img"
        aria-label={`Guitar fretboard in ${root}`}
      >
        {/* Fretboard wood background */}
        <rect
          x={leftPad}
          y={topPad - 8}
          width={fretCount * fretWidth}
          height={5 * stringSpacing + 16}
          rx={8}
          fill="#0f172a"
          stroke="#1e293b"
          strokeWidth={1.5}
        />

        {/* Fret wires & fret numbers */}
        {Array.from({ length: fretCount + 1 }, (_, i) => {
          const fretNum = minFret + i;
          const x = leftPad + i * fretWidth;
          const isNut = fretNum === 0 && i === 0;

          return (
            <g key={`fret-${fretNum}`}>
              <line
                x1={x}
                y1={topPad - 8}
                x2={x}
                y2={topPad + 5 * stringSpacing + 8}
                stroke={isNut ? '#cbd5e1' : '#334155'}
                strokeWidth={isNut ? 4 : 1.5}
              />
              {i < fretCount && (
                <>
                  {INLAY_FRETS.has(fretNum) && (
                    <circle
                      cx={x + fretWidth / 2}
                      cy={topPad + 2.5 * stringSpacing}
                      r={fretNum === 12 ? 5.5 : 4}
                      fill="#1e293b"
                    />
                  )}
                  <text
                    x={x + fretWidth / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fill="#64748b"
                    fontFamily="monospace"
                  >
                    {fretNum}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Guitar strings (top = 1st string index 5, bottom = 6th string index 0) */}
        {STRING_LABELS.map((label, visualRow) => {
          const y = topPad + visualRow * stringSpacing;
          const thickness = 1 + visualRow * 0.35;
          return (
            <g key={`str-${visualRow}`}>
              <text
                x={16}
                y={y + 4}
                textAnchor="middle"
                fontSize={12}
                fontWeight="600"
                fill="#94a3b8"
                fontFamily="monospace"
              >
                {label}
              </text>
              <line
                x1={leftPad}
                y1={y}
                x2={leftPad + fretCount * fretWidth}
                y2={y}
                stroke="#475569"
                strokeWidth={thickness}
              />
            </g>
          );
        })}

        {/* Scale & active note markers */}
        {positions.map((pos) => {
          const visualRow = 5 - pos.stringIndex;
          const cx = leftPad + (pos.fret - minFret + 0.5) * fretWidth;
          const cy = topPad + visualRow * stringSpacing;

          const isActive = hasExactMidiInView
            ? pos.midi === activeMidi
            : activeSemitone !== null && pos.midi % 12 === activeSemitone;

          const fill = isActive
            ? '#34d399'
            : pos.isRoot
              ? '#38bdf8'
              : '#1e293b';
          const stroke = isActive
            ? '#a7f3d0'
            : pos.isRoot
              ? '#7dd3fc'
              : '#64748b';
          const textColor = isActive || pos.isRoot ? '#020617' : '#e2e8f0';

          return (
            <g key={`note-${pos.stringIndex}-${pos.fret}`}>
              {isActive && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={15}
                  fill="rgba(52, 211, 153, 0.25)"
                  stroke="#34d399"
                  strokeWidth={1.5}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={11}
                fill={fill}
                stroke={stroke}
                strokeWidth={isActive ? 2 : 1.5}
              />
              <text
                x={cx}
                y={cy + 3.5}
                textAnchor="middle"
                fontSize={10}
                fontWeight="700"
                fill={textColor}
              >
                {pos.note}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
