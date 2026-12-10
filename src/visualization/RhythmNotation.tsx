import { useMemo } from 'react';
import { TIME_SIGNATURE_SPECS } from '../audio';
import type { RhythmEvent, RhythmFigure, TimeSignature } from '../types';
import {
  RhythmFigureGlyph,
  STEM_HEIGHT,
  STEM_OFFSET_X,
} from './RhythmFigureGlyph';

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
  beatBucket: number;
}

interface BeamSegment {
  x1: number;
  x2: number;
  y: number;
}

interface BeamGroup {
  memberIndices: number[];
  primaryBeam: BeamSegment;
  secondaryBeams: BeamSegment[];
}

const STAFF_Y = 74;
const TIME_SIG_WIDTH = 54;
const BAR_PAD_X = 24;
const MIN_EVENT_WIDTH = 42;
const BEAT_PIXEL_WIDTH = 56;
const PRIMARY_BEAM_Y = STAFF_Y - STEM_HEIGHT;
const SECONDARY_BEAM_Y = PRIMARY_BEAM_Y + 8;

function isBeamableFigure(figure: RhythmFigure): boolean {
  return (
    figure === 'eighth' ||
    figure === 'dotted_eighth' ||
    figure === 'sixteenth'
  );
}

/**
 * Computes beat-aligned beam groups for consecutive beamable notes.
 * - Simple meters (2/4, 3/4, 4/4): groups by 1.0 quarter-note beat (pairs of 8ths, fours of 16ths).
 * - Compound meter (6/8): groups by 1.5 quarter-note beats (triplets of 8ths, compound 16th groups).
 */
function buildBeamGroups(positioned: PositionedEvent[]): {
  beamGroups: BeamGroup[];
  beamedEventIndices: Set<number>;
} {
  const beamGroups: BeamGroup[] = [];
  const beamedEventIndices = new Set<number>();

  let i = 0;
  while (i < positioned.length) {
    const startItem = positioned[i];
    if (!isBeamableFigure(startItem.event.figure)) {
      i += 1;
      continue;
    }

    const group: PositionedEvent[] = [startItem];
    let j = i + 1;
    while (j < positioned.length) {
      const next = positioned[j];
      if (
        !isBeamableFigure(next.event.figure) ||
        next.barIndex !== startItem.barIndex ||
        next.beatBucket !== startItem.beatBucket
      ) {
        break;
      }
      group.push(next);
      j += 1;
    }

    if (group.length >= 2) {
      const stemXs = group.map((item) => item.x + STEM_OFFSET_X);
      const primaryBeam: BeamSegment = {
        x1: stemXs[0] - 1,
        x2: stemXs[stemXs.length - 1] + 1,
        y: PRIMARY_BEAM_Y,
      };

      const secondaryBeams: BeamSegment[] = [];
      let k = 0;
      while (k < group.length) {
        if (group[k].event.figure !== 'sixteenth') {
          k += 1;
          continue;
        }
        let end = k;
        while (
          end + 1 < group.length &&
          group[end + 1].event.figure === 'sixteenth'
        ) {
          end += 1;
        }

        if (end > k) {
          secondaryBeams.push({
            x1: stemXs[k] - 1,
            x2: stemXs[end] + 1,
            y: SECONDARY_BEAM_Y,
          });
        } else {
          // Single 16th in a mixed group (e.g. dotted 8th + 16th): short inward beamlet
          const pointRight = k === 0;
          const sx = stemXs[k];
          secondaryBeams.push({
            x1: pointRight ? sx - 1 : sx - 12,
            x2: pointRight ? sx + 12 : sx + 1,
            y: SECONDARY_BEAM_Y,
          });
        }
        k = end + 1;
      }

      const memberIndices = group.map((item) => item.index);
      memberIndices.forEach((idx) => beamedEventIndices.add(idx));
      beamGroups.push({ memberIndices, primaryBeam, secondaryBeams });
    }

    i = j;
  }

  return { beamGroups, beamedEventIndices };
}

/**
 * Large-scale dark-mode SVG rhythm notation renderer.
 * Renders time signature, barlines, beat-grouped beamed notes, rests,
 * and independent real-time active highlighting per event.
 */
export function RhythmNotation({
  events,
  timeSignature,
  activeEventIndex,
  title,
}: RhythmNotationProps) {
  const { quartersPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
  const beamGroupSizeQuarters = timeSignature === '6/8' ? 1.5 : 1.0;
  const [topNum, bottomNum] = timeSignature.split('/');

  const { positioned, barlines, beamGroups, beamedEventIndices, totalWidth } =
    useMemo(() => {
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
        const beatBucket = Math.floor(
          (beatsInCurrentBar + 1e-6) / beamGroupSizeQuarters,
        );

        items.push({
          event,
          index,
          x: centerX,
          width,
          barIndex,
          beatBucket,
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

      const beams = buildBeamGroups(items);
      const minWidth = 360;
      const finalWidth = Math.max(minWidth, cursorX + 24);
      return {
        positioned: items,
        barlines: bars,
        beamGroups: beams.beamGroups,
        beamedEventIndices: beams.beamedEventIndices,
        totalWidth: finalWidth,
      };
    }, [events, quartersPerBar, beamGroupSizeQuarters]);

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

            {/* Grouped horizontal beams */}
            {beamGroups.map((group, gIdx) => {
              const hasActiveMember =
                activeEventIndex !== null &&
                group.memberIndices.includes(activeEventIndex);
              const beamColor = hasActiveMember ? '#a7f3d0' : '#f8fafc';

              return (
                <g key={`beam-${gIdx}`}>
                  <line
                    x1={group.primaryBeam.x1}
                    y1={group.primaryBeam.y}
                    x2={group.primaryBeam.x2}
                    y2={group.primaryBeam.y}
                    stroke={beamColor}
                    strokeWidth={4.5}
                    strokeLinecap="butt"
                  />
                  {group.secondaryBeams.map((sb, sbIdx) => (
                    <line
                      key={`sb-${gIdx}-${sbIdx}`}
                      x1={sb.x1}
                      y1={sb.y}
                      x2={sb.x2}
                      y2={sb.y}
                      stroke={beamColor}
                      strokeWidth={3.6}
                      strokeLinecap="butt"
                    />
                  ))}
                </g>
              );
            })}

            {/* Individual rhythmic events (independently highlightable) */}
            {positioned.map(({ event, index, x, width }) => {
              const isActive = activeEventIndex === index;
              const pillWidth = Math.max(32, width - 8);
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
                    suppressFlags={beamedEventIndices.has(index)}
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
