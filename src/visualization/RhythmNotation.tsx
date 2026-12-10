import { useMemo } from 'react';
import { TIME_SIGNATURE_SPECS } from '../audio';
import type { RhythmEvent, TimeSignature } from '../types';
import { RhythmFigureGlyph } from './RhythmFigureGlyph';

interface RhythmNotationProps {
  events: RhythmEvent[];
  timeSignature: TimeSignature;
  /** Index of the currently sounding event (or null when stopped). */
  activeEventIndex: number | null;
  /** Optional title displayed above the staff. */
  title?: string;
}

interface PositionedEvent {
  event: RhythmEvent;
  index: number;
  x: number;
  width: number;
  barIndex: number;
}

const STAFF_Y = 74;
const TIME_SIG_WIDTH = 54;
const BAR_PAD_X = 24;
const MIN_EVENT_WIDTH = 44;
const BEAT_PIXEL_WIDTH = 56;

/**
 * Large-scale dark-mode SVG rhythm notation renderer.
 * Displays time signature, barlines, rhythmic figures/rests, and real-time active highlight.
 */
export function RhythmNotation({
  events,
  timeSignature,
  activeEventIndex,
  title,
}: RhythmNotationProps) {
  const { quartersPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
  const [topNum, bottomNum] = timeSignature.split('/');

  const { positioned, barlines, totalWidth } = useMemo(() => {
    const items: PositionedEvent[] = [];
    const bars: number[] = [];
    let cursorX = TIME_SIG_WIDTH + BAR_PAD_X;
    let beatsInCurrentBar = 0;
    let barIndex = 0;

    events.forEach((event, index) => {
      const width = Math.max(
        MIN_EVENT_WIDTH,
        event.durationBeats * BEAT_PIXEL_WIDTH,
      );
      const centerX = cursorX + width / 2;

      items.push({
        event,
        index,
        x: centerX,
        width,
        barIndex,
      });

      cursorX += width;
      beatsInCurrentBar += event.durationBeats;

      if (Math.abs(beatsInCurrentBar - quartersPerBar) < 0.001) {
        cursorX += BAR_PAD_X * 0.6;
        bars.push(cursorX);
        cursorX += BAR_PAD_X * 0.6;
        beatsInCurrentBar = 0;
        barIndex += 1;
      }
    });

    const minWidth = 360;
    const finalWidth = Math.max(minWidth, cursorX + 24);
    return {
      positioned: items,
      barlines: bars,
      totalWidth: finalWidth,
    };
  }, [events, quartersPerBar]);

  return (
    <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 shadow-inner">
      {title && (
        <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
          <span>{title}</span>
          <span>{timeSignature}</span>
        </div>
      )}

      {events.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-700/80 bg-slate-950/50 text-sm text-slate-400">
          Tap figures or rests below to build your measure.
        </div>
      ) : (
        <div className="w-full overflow-x-auto pb-2">
          <svg
            viewBox={`0 0 ${totalWidth} 126`}
            className="h-36 sm:h-44 min-w-full"
            style={{ width: `${totalWidth}px` }}
            role="img"
            aria-label={`Rhythm notation in ${timeSignature}`}
          >
            {/* Single-line rhythmic staff */}
            <line
              x1={12}
              y1={STAFF_Y}
              x2={totalWidth - 12}
              y2={STAFF_Y}
              stroke="#475569"
              strokeWidth={2}
            />

            {/* Time signature */}
            <g fill="#e2e8f0" textAnchor="middle" fontWeight="700">
              <text x={32} y={STAFF_Y - 10} fontSize={26}>
                {topNum}
              </text>
              <text x={32} y={STAFF_Y + 22} fontSize={26}>
                {bottomNum}
              </text>
            </g>

            {/* Opening barline */}
            <line
              x1={TIME_SIG_WIDTH + 6}
              y1={STAFF_Y - 26}
              x2={TIME_SIG_WIDTH + 6}
              y2={STAFF_Y + 26}
              stroke="#64748b"
              strokeWidth={2}
            />

            {/* Measure barlines */}
            {barlines.map((bx, i) => {
              const isFinal = i === barlines.length - 1;
              return (
                <g key={`bar-${i}`}>
                  <line
                    x1={bx}
                    y1={STAFF_Y - 26}
                    x2={bx}
                    y2={STAFF_Y + 26}
                    stroke="#64748b"
                    strokeWidth={isFinal ? 2.5 : 2}
                  />
                  {isFinal && (
                    <line
                      x1={bx + 5}
                      y1={STAFF_Y - 26}
                      x2={bx + 5}
                      y2={STAFF_Y + 26}
                      stroke="#94a3b8"
                      strokeWidth={4}
                    />
                  )}
                </g>
              );
            })}

            {/* Rhythmic events */}
            {positioned.map(({ event, index, x, width }) => {
              const isActive = activeEventIndex === index;
              const pillWidth = Math.max(34, width - 8);
              const color = isActive
                ? '#34d399' // emerald-400
                : event.isRest
                  ? '#94a3b8' // slate-400
                  : '#f8fafc'; // slate-50

              return (
                <g key={`ev-${index}`}>
                  {isActive && (
                    <rect
                      x={x - pillWidth / 2}
                      y={14}
                      width={pillWidth}
                      height={98}
                      rx={12}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#10b981"
                      strokeWidth={2}
                    />
                  )}
                  <RhythmFigureGlyph
                    figure={event.figure}
                    x={x}
                    y={STAFF_Y}
                    color={color}
                    accent={event.accent}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
