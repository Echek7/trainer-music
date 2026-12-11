import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ensureAudioContext,
  LookaheadScheduler,
  playMetronomeClick,
  TIME_SIGNATURE_SPECS,
} from '../audio';
import {
  RHYTHM_TREATISE_CATALOG,
  TREATISE_BOOKS,
  type TreatiseBookId,
  type TreatiseItem,
} from '../data/rhythmTreatise';
import type { RhythmPattern, TimeSignature } from '../types';
import { RhythmNotation } from '../visualization';
import { MultiSystemPracticeModal } from './MultiSystemPracticeModal';

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];

function formatSheetBeatLabel(
  timeSignature: TimeSignature,
  beatInBar: number,
): string {
  if (timeSignature === '6/8') {
    const pulse = beatInBar < 3 ? 1 : 2;
    return pulse === 1
      ? 'Pulso 1/2 · 1 · la · le'
      : 'Pulso 2/2 · 2 · la · le';
  }
  const { beatsPerBar } = TIME_SIGNATURE_SPECS[timeSignature];
  return `Tiempo ${beatInBar + 1} de ${beatsPerBar}`;
}

export function TreatiseSheet() {
  const [selectedBook, setSelectedBook] = useState<'ALL' | TreatiseBookId>('ALL');
  const [meterFilter, setMeterFilter] = useState<'ALL' | TimeSignature>('ALL');
  const [bpm, setBpm] = useState<number>(84);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(true);
  const [playingItemId, setPlayingItemId] = useState<string | null>(null);
  const [activeEventIndex, setActiveEventIndex] = useState<number | null>(null);
  const [currentBeatLabel, setCurrentBeatLabel] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalBookId, setModalBookId] = useState<TreatiseBookId>('I');
  const [modalMeter, setModalMeter] = useState<TimeSignature>('4/4');

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const uiTimeoutsRef = useRef<Set<number>>(new Set());

  const clearUiTimers = useCallback(() => {
    if (beatTimerRef.current !== null) {
      window.clearInterval(beatTimerRef.current);
      beatTimerRef.current = null;
    }
    for (const id of uiTimeoutsRef.current) {
      window.clearTimeout(id);
    }
    uiTimeoutsRef.current.clear();
  }, []);

  const stopSheetPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    clearUiTimers();
    setPlayingItemId(null);
    setActiveEventIndex(null);
    setCurrentBeatLabel(null);
  }, [clearUiTimers]);

  useEffect(() => {
    return () => {
      stopSheetPlayback();
    };
  }, [stopSheetPlayback]);

  const filteredItems = useMemo(() => {
    return RHYTHM_TREATISE_CATALOG.filter((entry) => {
      const bookOk = selectedBook === 'ALL' || entry.book === selectedBook;
      const meterOk =
        meterFilter === 'ALL' ||
        entry.compatibleTimeSignatures.includes(meterFilter);
      return bookOk && meterOk;
    });
  }, [selectedBook, meterFilter]);

  const groupedByBook = useMemo(() => {
    return TREATISE_BOOKS.map((book) => ({
      book,
      items: filteredItems.filter((item) => item.book === book.id),
    })).filter((group) => group.items.length > 0);
  }, [filteredItems]);

  const startDirectMetronome = useCallback(
    async (meter: TimeSignature, targetBpm: number, enabled: boolean) => {
      if (!enabled) return;
      const ctx = await ensureAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const spec = TIME_SIGNATURE_SPECS[meter];
      const beatSec =
        meter === '6/8'
          ? (60 / targetBpm) * 1.5
          : (60 / targetBpm) * spec.beatUnitInQuarters;

      let beatIndex = 0;
      let nextTime = ctx.currentTime + 0.03;

      const scheduleBeats = () => {
        const horizon = ctx.currentTime + 0.12;
        while (nextTime < horizon) {
          const beatInBar = beatIndex % spec.beatsPerBar;
          const isDownbeat = beatInBar === 0;
          const isSecondary = meter === '6/8' && beatInBar === 1;
          playMetronomeClick(ctx, nextTime, isDownbeat, isSecondary);

          const delayMs = Math.max(0, (nextTime - ctx.currentTime) * 1000);
          const timeoutId = window.setTimeout(() => {
            uiTimeoutsRef.current.delete(timeoutId);
            setCurrentBeatLabel(formatSheetBeatLabel(meter, beatInBar));
          }, delayMs);
          uiTimeoutsRef.current.add(timeoutId);

          beatIndex += 1;
          nextTime += beatSec;
        }
      };

      scheduleBeats();
      beatTimerRef.current = window.setInterval(scheduleBeats, 25);
    },
    [],
  );

  const handleTogglePlayItem = useCallback(
    async (entry: TreatiseItem) => {
      if (playingItemId === entry.id) {
        stopSheetPlayback();
        return;
      }

      stopSheetPlayback();

      const effectiveMeter: TimeSignature =
        meterFilter !== 'ALL' &&
        entry.compatibleTimeSignatures.includes(meterFilter)
          ? meterFilter
          : entry.timeSignature;

      const pattern: RhythmPattern = {
        id: `treatise-${entry.id}`,
        name: entry.title,
        timeSignature: effectiveMeter,
        bars: 1,
        events: entry.events,
      };

      const scheduler = new LookaheadScheduler({
        bpm,
        timeSignature: effectiveMeter,
        metronomeEnabled: false, // Lo maneja startDirectMetronome para evitar cortes
        loop: false,
        pattern,
        onActiveEventChange: (idx) => {
          setActiveEventIndex(idx);
        },
        onPlaybackEnd: () => {
          stopSheetPlayback();
        },
      });

      schedulerRef.current = scheduler;
      setPlayingItemId(entry.id);
      await startDirectMetronome(effectiveMeter, bpm, metronomeEnabled);
      await scheduler.start();
    },
    [
      playingItemId,
      stopSheetPlayback,
      meterFilter,
      bpm,
      metronomeEnabled,
      startDirectMetronome,
    ],
  );

  const openMultiSystemForBook = useCallback(
    (bookId: TreatiseBookId) => {
      stopSheetPlayback();
      setModalBookId(bookId);
      const defaultMeter: TimeSignature =
        meterFilter !== 'ALL'
          ? meterFilter
          : bookId === 'V'
            ? '6/8'
            : '4/4';
      setModalMeter(defaultMeter);
      setModalOpen(true);
    },
    [stopSheetPlayback, meterFilter],
  );

  const handleBpmChange = (nextBpm: number) => {
    const clamped = Math.min(200, Math.max(40, nextBpm));
    setBpm(clamped);
    schedulerRef.current?.setBpm(clamped);
  };

  return (
    <section className="space-y-6 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Tratado Sistemático de Lectura y Ejecución Rítmica
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
              Lámina Interactiva de Figuras, Subdivisiones y Compases
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">
              Haz clic en cualquier fila o en <strong>Escuchar</strong> para oírla con metrónomo y resaltado en tiempo real, o abre <strong>Practicar varios sistemas</strong> para leer compases encadenados.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              openMultiSystemForBook(selectedBook === 'ALL' ? 'I' : selectedBook)
            }
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
          >
            Practicar varios sistemas
          </button>
        </div>

        {playingItemId && currentBeatLabel && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2 text-xs font-mono text-emerald-300 flex items-center justify-between">
            <span>Reproduciendo con pulso de referencia</span>
            <strong>{currentBeatLabel}</strong>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedBook('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedBook === 'ALL'
                  ? 'bg-slate-100 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Todos (I–V)
            </button>
            {TREATISE_BOOKS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBook(b.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedBook === b.id
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {b.roman}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-400 mr-1">Compás:</span>
              <button
                type="button"
                onClick={() => setMeterFilter('ALL')}
                className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                  meterFilter === 'ALL'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                Todos
              </button>
              {TIME_SIGNATURES.map((ts) => (
                <button
                  key={ts}
                  type="button"
                  onClick={() => setMeterFilter(ts)}
                  className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                    meterFilter === ts
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {ts}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span>BPM: {bpm}</span>
              <input
                type="range"
                min={40}
                max={200}
                value={bpm}
                onChange={(e) => handleBpmChange(Number(e.target.value))}
                className="w-24 accent-emerald-400"
              />
            </label>

            <button
              type="button"
              onClick={() => setMetronomeEnabled((v) => !v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                metronomeEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              Metrónomo: {metronomeEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {groupedByBook.map(({ book, items }) => (
        <div
          key={book.id}
          className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
            <div>
              <h3 className="text-lg font-bold text-white">
                {book.roman}. {book.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                {book.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMultiSystemForBook(book.id)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:border-emerald-500/60 transition cursor-pointer"
            >
              Varios sistemas ({book.roman})
            </button>
          </div>

          <div className="divide-y divide-slate-800/70">
            {items.map((entry) => {
              const isThisPlaying = playingItemId === entry.id;
              const effectiveMeter: TimeSignature =
                meterFilter !== 'ALL' &&
                entry.compatibleTimeSignatures.includes(meterFilter)
                  ? meterFilter
                  : entry.timeSignature;

              return (
                <div
                  key={entry.id}
                  onClick={() => void handleTogglePlayItem(entry)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void handleTogglePlayItem(entry);
                    }
                  }}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-4 py-4 px-3 rounded-xl transition cursor-pointer ${
                    isThisPlaying
                      ? 'bg-emerald-950/25 ring-1 ring-emerald-500/40'
                      : 'hover:bg-slate-900/70'
                  }`}
                >
                  <div className="lg:col-span-5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase tracking-wider text-slate-400">
                        {entry.section}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-200">
                        {entry.wholeFraction}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white">
                      {entry.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-slate-900 border border-slate-800 px-2 py-0.5 text-slate-300">
                        Duración: <strong>{entry.simpleBeatsLabel}</strong>
                      </span>
                      <span className="rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 font-mono">
                        Conteo: <strong>{entry.countGuide}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed pt-1">
                      {entry.explanation}
                    </p>
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between gap-2">
                    <RhythmNotation
                      events={entry.events}
                      timeSignature={effectiveMeter}
                      activeEventIndex={isThisPlaying ? activeEventIndex : null}
                    />
                    <div
                      className="flex items-center justify-between text-xs text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>
                        Compás de muestra: <strong>{effectiveMeter}</strong> (
                        {effectiveMeter === '6/8'
                          ? '2 pulsos compuestos de negra con puntillo'
                          : 'pulso de negra'}
                        )
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleTogglePlayItem(entry)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          isThisPlaying
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        }`}
                      >
                        {isThisPlaying ? 'Detener' : 'Escuchar'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <MultiSystemPracticeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialBookId={modalBookId}
        initialTimeSignature={modalMeter}
        initialBpm={bpm}
        initialMetronomeEnabled={metronomeEnabled}
      />
    </section>
  );
}