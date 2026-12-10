import { useMemo } from 'react';
import { getKeyboardNotes } from '../data/scalesAndModes';
import type { NoteName } from '../types';

interface PianoKeyboardProps {
  root: NoteName;
  intervals: number[];
  /** Currently sounding MIDI note (or null when stopped). */
  activeMidi: number | null;
  startMidi?: number;
  endMidi?: number;
}

/**
 * Dark-mode SVG Piano Keyboard renderer spanning C3–G5 (default).
 * Marks scale notes, distinguishes roots, and highlights active playback notes.
 */
export function PianoKeyboard({
  root,
  intervals,
  activeMidi,
  startMidi = 40,
  endMidi = 84,
}: PianoKeyboardProps) {
  const keys = useMemo(
    () => getKeyboardNotes(root, intervals, startMidi, endMidi),
    [root, intervals, startMidi, endMidi],
  );

  const whiteKeys = useMemo(() => keys.filter((k) => !k.isBlackKey), [keys]);
  const whiteWidth = 34;
  const whiteHeight = 140;
  const blackWidth = 22;
  const blackHeight = 86;
  const totalWidth = whiteKeys.length * whiteWidth;

  // Map each MIDI key to its horizontal X position
  const positioned = useMemo(() => {
    let whiteIdx = 0;
    return keys.map((key) => {
      if (!key.isBlackKey) {
        const x = whiteIdx * whiteWidth;
        whiteIdx += 1;
        return { key, x };
      }
      // Black key sits straddling the boundary before the next white key
      const x = whiteIdx * whiteWidth - blackWidth / 2;
      return { key, x };
    });
  }, [keys]);

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/90 p-3 sm:p-5">
      <svg
        viewBox={`0 0 ${totalWidth} ${whiteHeight + 16}`}
        className="min-w-full h-40 sm:h-48"
        style={{ width: `${totalWidth}px` }}
        role="img"
        aria-label={`Piano keyboard in ${root}`}
      >
        {/* White keys first */}
        {positioned
          .filter((item) => !item.key.isBlackKey)
          .map(({ key, x }) => {
            const isActive = activeMidi === key.midi;
            const fill = isActive
              ? '#34d399'
              : key.isRoot
                ? '#bae6fd'
                : key.inScale
                  ? '#f1f5f9'
                  : '#cbd5e1';

            return (
              <g key={`wk-${key.midi}`}>
                <rect
                  x={x + 1}
                  y={4}
                  width={whiteWidth - 2}
                  height={whiteHeight}
                  rx={5}
                  fill={fill}
                  stroke={isActive ? '#059669' : '#334155'}
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
                {key.inScale && (
                  <>
                    <circle
                      cx={x + whiteWidth / 2}
                      cy={whiteHeight - 24}
                      r={6}
                      fill={
                        isActive
                          ? '#022c22'
                          : key.isRoot
                            ? '#0284c7'
                            : '#475569'
                      }
                    />
                    <text
                      x={x + whiteWidth / 2}
                      y={whiteHeight - 6}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight="700"
                      fill="#0f172a"
                    >
                      {key.note}
                    </text>
                  </>
                )}
              </g>
            );
          })}

        {/* Black keys layered on top */}
        {positioned
          .filter((item) => item.key.isBlackKey)
          .map(({ key, x }) => {
            const isActive = activeMidi === key.midi;
            const fill = isActive
              ? '#34d399'
              : key.isRoot
                ? '#0284c7'
                : key.inScale
                  ? '#334155'
                  : '#0f172a';

            return (
              <g key={`bk-${key.midi}`}>
                <rect
                  x={x}
                  y={4}
                  width={blackWidth}
                  height={blackHeight}
                  rx={4}
                  fill={fill}
                  stroke={isActive ? '#a7f3d0' : '#1e293b'}
                  strokeWidth={1.5}
                />
                {key.inScale && (
                  <text
                    x={x + blackWidth / 2}
                    y={blackHeight - 10}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight="700"
                    fill={isActive ? '#022c22' : '#f8fafc'}
                  >
                    {key.note}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}
