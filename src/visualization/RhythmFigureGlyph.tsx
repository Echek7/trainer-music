import type { RhythmFigure } from '../types';

interface RhythmFigureGlyphProps {
  figure: RhythmFigure;
  /** Center X coordinate in SVG units. */
  x?: number;
  /** Staff-line Y coordinate in SVG units. */
  y?: number;
  color?: string;
  accent?: boolean;
  /** When true, omits individual flags because the note is joined by a shared beam. */
  suppressFlags?: boolean;
}

/** X offset from note center to stem center in SVG units. */
export const STEM_OFFSET_X = 7.2;
/** Y offset from staff line to top of stem in SVG units. */
export const STEM_HEIGHT = 36;

export function RhythmFigureGlyph({
  figure,
  x = 0,
  y = 48,
  color = 'currentColor',
  accent = false,
  suppressFlags = false,
}: RhythmFigureGlyphProps) {
  const isDotted =
    figure === 'dotted_half' ||
    figure === 'dotted_quarter' ||
    figure === 'dotted_eighth' ||
    figure === 'dotted_half_rest' ||
    figure === 'dotted_quarter_rest' ||
    figure === 'dotted_eighth_rest';

  const isHollowHead =
    figure === 'whole' || figure === 'half' || figure === 'dotted_half';

  const hasStem =
    figure !== 'whole' &&
    figure !== 'whole_rest' &&
    figure !== 'half_rest' &&
    figure !== 'dotted_half_rest' &&
    figure !== 'quarter_rest' &&
    figure !== 'dotted_quarter_rest' &&
    figure !== 'eighth_rest' &&
    figure !== 'dotted_eighth_rest' &&
    figure !== 'sixteenth_rest';

  const flagCount = suppressFlags
    ? 0
    : figure === 'eighth' || figure === 'dotted_eighth'
      ? 1
      : figure === 'sixteenth'
        ? 2
        : 0;

  if (figure === 'whole_rest') {
    return (
      <g transform={`translate(${x}, ${y})`} fill={color}>
        <rect x={-9} y={-8} width={18} height={6} rx={1} />
      </g>
    );
  }

  if (figure === 'half_rest' || figure === 'dotted_half_rest') {
    return (
      <g transform={`translate(${x}, ${y})`} fill={color}>
        <rect x={-9} y={-2} width={18} height={6} rx={1} />
        {figure === 'dotted_half_rest' && (
          <circle cx={14.5} cy={1} r={2.6} fill={color} />
        )}
      </g>
    );
  }

  if (figure === 'quarter_rest' || figure === 'dotted_quarter_rest') {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <path
          d="M -3 -16 L 4 -7 L -4 1 L 4 9 C -1 12 -4 16 1 20"
          stroke={color}
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {figure === 'dotted_quarter_rest' && (
          <circle cx={12.5} cy={1} r={2.6} fill={color} />
        )}
      </g>
    );
  }

  if (figure === 'eighth_rest' || figure === 'dotted_eighth_rest') {
    return (
      <g transform={`translate(${x}, ${y})`} fill={color} stroke={color}>
        <circle cx={-3} cy={-8} r={3.2} stroke="none" />
        <path
          d="M -2 -8 Q 4 -6 6 -10 L -2 14"
          fill="none"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        {figure === 'dotted_eighth_rest' && (
          <circle cx={12.5} cy={-4} r={2.6} stroke="none" fill={color} />
        )}
      </g>
    );
  }

  if (figure === 'sixteenth_rest') {
    return (
      <g transform={`translate(${x}, ${y})`} fill={color} stroke={color}>
        <circle cx={-3} cy={-12} r={2.9} stroke="none" />
        <circle cx={-5} cy={-2} r={2.9} stroke="none" />
        <path
          d="M -2 -12 Q 4 -10 6 -14 L -3 16 M -4 -2 Q 2 0 4 -4"
          fill="none"
          strokeWidth={2.3}
          strokeLinecap="round"
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y})`}>
      {accent && (
        <path
          d="M -7 18 L 7 22 L -7 26"
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      <ellipse
        cx={0}
        cy={0}
        rx={8.5}
        ry={6.2}
        transform="rotate(-20)"
        fill={isHollowHead ? 'none' : color}
        stroke={color}
        strokeWidth={isHollowHead ? 2.6 : 1.5}
      />

      {hasStem && (
        <line
          x1={STEM_OFFSET_X}
          y1={-1}
          x2={STEM_OFFSET_X}
          y2={-STEM_HEIGHT}
          stroke={color}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      )}

      {flagCount >= 1 && (
        <path
          d={`M ${STEM_OFFSET_X} -${STEM_HEIGHT} C 17 -30, 19 -20, 13 -13`}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}
      {flagCount >= 2 && (
        <path
          d={`M ${STEM_OFFSET_X} -27 C 17 -21, 19 -11, 13 -4`}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}

      {isDotted && <circle cx={14.5} cy={1} r={2.6} fill={color} />}
    </g>
  );
}

interface RhythmFigureIconProps {
  figure: RhythmFigure;
  className?: string;
}

export function RhythmFigureIcon({
  figure,
  className = 'w-8 h-10',
}: RhythmFigureIconProps) {
  return (
    <svg viewBox="-22 0 54 76" className={className} aria-hidden="true">
      <RhythmFigureGlyph figure={figure} x={0} y={48} color="currentColor" />
    </svg>
  );
}