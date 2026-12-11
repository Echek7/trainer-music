import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LookaheadScheduler,
  TIME_SIGNATURE_SPECS,
  clampBpm,
  createTapTempo,
  ensureAudioContext,
  playSynthTone,
} from '../audio';
import {
  detectFundamentalFrequency,
  frequencyToPitchReading,
  type PitchReading,
} from '../audio/pitchDetector';
import { TUNING_PRESETS, type TunableInstrument } from '../data/tunings';
import type { TimeSignature } from '../types';

interface MetronomeTunerModalProps {
  open: boolean;
  onClose: () => void;
  initialBpm?: number;
  initialTimeSignature?: TimeSignature;
  onSyncBpm?: (bpm: number) => void;
}

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];

export const MetronomeTunerModal: React.FC<MetronomeTunerModalProps> = ({
  open,
  onClose,
  initialBpm = 100,
  initialTimeSignature = '4/4',
  onSyncBpm,
}) => {
  const [activeTab, setActiveTab] = useState<'metronome' | 'tuner'>('metronome');

  // --- Estado del Metrónomo ---
  const [bpm, setBpm] = useState<number>(() => clampBpm(initialBpm));
  const [timeSignature, setTimeSignature] = useState<TimeSignature>(initialTimeSignature);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [activeBar, setActiveBar] = useState<number>(1);

  const schedulerRef = useRef<LookaheadScheduler | null>(null);
  const tapTempoRef = useRef(createTapTempo());

  // --- Estado del Afinador ---
  const [instrument, setInstrument] = useState<TunableInstrument>('guitar');
  const availableTunings = useMemo(
    () => TUNING_PRESETS.filter((t) => t.instrument === instrument),
    [instrument],
  );
  const [tuningId, setTuningId] = useState<string>('guitar-standard');
  const activeTuning = useMemo(
    () =>
      availableTunings.find((t) => t.id === tuningId) ??
      availableTunings[0] ??
      TUNING_PRESETS[0],
    [availableTunings, tuningId],
  );
  const [selectedStringIdx, setSelectedStringIdx] = useState<number>(0);
  const [micEnabled, setMicEnabled] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [pitchReading, setPitchReading] = useState<PitchReading | null>(null);
  const [isInTune, setIsInTune] = useState<boolean>(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micRafRef = useRef<number | null>(null);

  // Refs para animación fluida (sin tirones ni parpadeo)
  const targetCentsRef = useRef<number | null>(null);
  const renderCentsRef = useRef<number>(0);
  const opacityRef = useRef<number>(0);
  const lastValidTimeRef = useRef<number>(0);
  const lastAudioCheckRef = useRef<number>(0);
  const lastReadingUiTimeRef = useRef<number>(0);

  const hBarTrackRef = useRef<HTMLDivElement | null>(null);
  const hKnobRef = useRef<HTMLDivElement | null>(null);
  const vBarTrackRef = useRef<HTMLDivElement | null>(null);
  const vKnobRef = useRef<HTMLDivElement | null>(null);

  const applyVisualMeter = (cents: number, opacity: number, inTuneNow: boolean) => {
    const clamped = Math.max(-50, Math.min(50, cents));
    const norm = clamped / 50; // -1 a +1

    if (hBarTrackRef.current && hKnobRef.current) {
      const trackWidth = hBarTrackRef.current.clientWidth;
      const maxOffset = Math.max(0, trackWidth / 2 - 12);
      const x = norm * maxOffset;
      hKnobRef.current.style.opacity = String(opacity);
      hKnobRef.current.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
      hKnobRef.current.style.backgroundColor = inTuneNow
        ? '#34d399'
        : clamped < 0
        ? '#38bdf8'
        : '#fbbf24';
    }

    if (vBarTrackRef.current && vKnobRef.current) {
      const trackHeight = vBarTrackRef.current.clientHeight;
      const maxOffsetY = Math.max(0, trackHeight / 2 - 10);
      // +50¢ arriba (-Y), -50¢ abajo (+Y)
      const y = -norm * maxOffsetY;
      vKnobRef.current.style.opacity = String(opacity);
      vKnobRef.current.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0)`;
      vKnobRef.current.style.backgroundColor = inTuneNow
        ? '#34d399'
        : clamped < 0
        ? '#38bdf8'
        : '#fbbf24';
    }
  };

  const stopMicrophone = () => {
    if (micRafRef.current !== null) {
      window.cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    micAnalyserRef.current = null;
    setMicEnabled(false);
    setPitchReading(null);
    setIsInTune(false);
    targetCentsRef.current = null;
    renderCentsRef.current = 0;
    opacityRef.current = 0;
    lastValidTimeRef.current = 0;
    lastAudioCheckRef.current = 0;
    lastReadingUiTimeRef.current = 0;
    applyVisualMeter(0, 0, false);
  };

  const handleInstrumentChange = (nextInstrument: TunableInstrument) => {
    stopMicrophone();
    setInstrument(nextInstrument);
    const first = TUNING_PRESETS.find((t) => t.instrument === nextInstrument);
    if (first) {
      setTuningId(first.id);
    }
    setSelectedStringIdx(0);
  };

  useEffect(() => {
    if (!open) {
      schedulerRef.current?.stop();
      setIsPlaying(false);
      setActiveBeat(null);
      return;
    }

    const scheduler = new LookaheadScheduler({
      bpm,
      timeSignature,
      metronomeEnabled: true,
      loop: true,
      onScheduleBeat: (beatEvent, ctx) => {
        const delayMs = Math.max(0, (beatEvent.time - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (scheduler.isRunning()) {
            setActiveBeat(beatEvent.beatInBar);
            setActiveBar(beatEvent.barNumber);
          }
        }, delayMs);
      },
    });

    schedulerRef.current = scheduler;

    return () => {
      scheduler.stop();
      schedulerRef.current = null;
    };
  }, [open]);

  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
    onSyncBpm?.(bpm);
  }, [bpm, onSyncBpm]);

  useEffect(() => {
    schedulerRef.current?.setTimeSignature(timeSignature);
    setActiveBeat(null);
  }, [timeSignature]);

  useEffect(() => {
    if (!open || activeTab !== 'tuner') {
      stopMicrophone();
    }
    return () => {
      stopMicrophone();
    };
  }, [open, activeTab]);

  const toggleMetronome = async () => {
    const scheduler = schedulerRef.current;
    if (!scheduler) return;

    if (scheduler.isRunning()) {
      scheduler.stop();
      setIsPlaying(false);
      setActiveBeat(null);
    } else {
      setActiveBar(1);
      await scheduler.start();
      setIsPlaying(true);
    }
  };

  const handleTapTempo = () => {
    const nextBpm = tapTempoRef.current.tap();
    if (nextBpm !== null) {
      setBpm(clampBpm(nextBpm));
    }
  };

  const playReferenceTone = async (frequencyHz: number, idx: number) => {
    setSelectedStringIdx(idx);
    const ctx = await ensureAudioContext();
    playSynthTone(ctx, ctx.currentTime + 0.02, frequencyHz, 1.5, { gain: 0.25 });
  };

  const toggleMicrophone = async () => {
    if (micEnabled) {
      stopMicrophone();
      return;
    }

    setMicError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError('Tu navegador no soporta captura de micrófono.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const ctx = await ensureAudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();

      const isHeavyGuitar =
        instrument === 'guitar' &&
        (activeTuning.strings.length >= 7 ||
          ['d', 'csharp', 'c', 'b', 'bb', 'a', 'drop-a'].some((k) =>
            activeTuning.id.includes(k),
          ));

      analyser.fftSize = instrument === 'bass' || isHeavyGuitar ? 8192 : 4096;
      source.connect(analyser);

      micStreamRef.current = stream;
      micAnalyserRef.current = analyser;
      setMicEnabled(true);
      lastValidTimeRef.current = performance.now();

      const buffer = new Float32Array(analyser.fftSize);
      const minFreq = instrument === 'bass' ? 20 : isHeavyGuitar ? 27 : 70;
      const maxFreq = instrument === 'bass' ? 450 : 1100;

      const tick = (now: number) => {
        const currentAnalyser = micAnalyserRef.current;
        if (!currentAnalyser) return;

        // Análisis de audio cada ~35 ms
        if (now - lastAudioCheckRef.current >= 35) {
          lastAudioCheckRef.current = now;
          currentAnalyser.getFloatTimeDomainData(buffer);

          const detected = detectFundamentalFrequency(
            buffer,
            ctx.sampleRate,
            minFreq,
            maxFreq,
          );

          if (detected) {
            const reading = frequencyToPitchReading(detected.frequencyHz, detected.clarity);
            if (reading) {
              lastValidTimeRef.current = now;
              targetCentsRef.current = reading.cents;
              opacityRef.current = Math.min(1, opacityRef.current + 0.35);

              // Actualiza texto de nota/Hz/cents cada ~80 ms para evitar re-renders excesivos
              if (now - lastReadingUiTimeRef.current >= 80) {
                lastReadingUiTimeRef.current = now;
                setPitchReading(reading);
                setIsInTune(Math.abs(reading.cents) <= 5);
              }
            }
          } else {
            const elapsed = now - lastValidTimeRef.current;
            if (elapsed > 1500) {
              targetCentsRef.current = null;
              opacityRef.current = Math.max(0, opacityRef.current - 0.08);
              if (opacityRef.current <= 0.02) {
                setPitchReading(null);
                setIsInTune(false);
              }
            } else if (elapsed > 450) {
              // Atenuación suave sin borrar de golpe
              opacityRef.current = Math.max(0.35, opacityRef.current - 0.04);
            }
          }
        }

        // Interpolación continua por cuadro para movimiento suave tipo Tuna
        if (targetCentsRef.current !== null) {
          const diff = targetCentsRef.current - renderCentsRef.current;
          renderCentsRef.current += diff * 0.28;
        } else {
          renderCentsRef.current *= 0.9;
        }

        applyVisualMeter(
          renderCentsRef.current,
          opacityRef.current,
          Math.abs(renderCentsRef.current) <= 5 && opacityRef.current > 0.4,
        );

        micRafRef.current = window.requestAnimationFrame(tick);
      };

      micRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      setMicError('No se pudo acceder al micrófono. Revisa los permisos del navegador.');
      stopMicrophone();
    }
  };

  if (!open) return null;

  const beatsPerBar = TIME_SIGNATURE_SPECS[timeSignature].beatsPerBar;
  const selectedString = activeTuning.strings[selectedStringIdx] ?? activeTuning.strings[0];
  const stringGridCols =
    activeTuning.strings.length >= 7
      ? 'grid-cols-4 sm:grid-cols-7'
      : activeTuning.strings.length === 5
      ? 'grid-cols-3 sm:grid-cols-5'
      : 'grid-cols-3 sm:grid-cols-6';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('metronome')}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                activeTab === 'metronome'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Metrónomo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tuner')}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                activeTab === 'tuner'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Afinador
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-slate-300 hover:bg-slate-700"
          >
            Cerrar
          </button>
        </div>

        {activeTab === 'metronome' && (
          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold tabular-nums">{bpm} BPM</div>
                <div className="text-xs text-slate-400">
                  Compás {timeSignature} · Compás #{activeBar}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBpm((b) => clampBpm(b - 1))}
                  className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={handleTapTempo}
                  className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium hover:bg-slate-700"
                >
                  Tap Tempo
                </button>
                <button
                  type="button"
                  onClick={() => setBpm((b) => clampBpm(b + 1))}
                  className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
                >
                  +1
                </button>
              </div>
            </div>

            <input
              type="range"
              min={40}
              max={200}
              value={bpm}
              onChange={(e) => setBpm(clampBpm(Number(e.target.value)))}
              className="w-full accent-amber-500"
            />

            <div className="flex flex-wrap gap-2">
              {TIME_SIGNATURES.map((ts) => (
                <button
                  key={ts}
                  type="button"
                  onClick={() => setTimeSignature(ts)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    timeSignature === ts
                      ? 'bg-slate-100 text-slate-900'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {ts}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-6 gap-2 pt-1">
              {Array.from({ length: beatsPerBar }).map((_, idx) => {
                const isCurrent = isPlaying && activeBeat === idx;
                const isAccent = idx === 0 || (timeSignature === '6/8' && idx === 3);
                return (
                  <div
                    key={idx}
                    className={`flex h-12 items-center justify-center rounded-xl border text-sm font-bold ${
                      isCurrent
                        ? isAccent
                          ? 'border-amber-300 bg-amber-500 text-slate-950'
                          : 'border-sky-300 bg-sky-500 text-slate-950'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleMetronome}
              className={`w-full rounded-xl py-3 text-sm font-semibold ${
                isPlaying
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              {isPlaying ? 'Detener metrónomo' : 'Iniciar metrónomo'}
            </button>
          </div>
        )}

        {activeTab === 'tuner' && (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex rounded-xl bg-slate-800 p-1">
                {(['guitar', 'bass'] as TunableInstrument[]).map((inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => handleInstrumentChange(inst)}
                    className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${
                      instrument === inst
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300'
                    }`}
                  >
                    {inst === 'guitar' ? 'Guitarra' : 'Bajo'}
                  </button>
                ))}
              </div>

              <select
                value={activeTuning.id}
                onChange={(e) => {
                  setTuningId(e.target.value);
                  setSelectedStringIdx(0);
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
              >
                {availableTunings.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-slate-400">{activeTuning.description}</p>

            <div>
              <div className="mb-2 text-xs font-medium text-slate-400">
                Cuerdas (toca para escuchar tono de referencia)
              </div>
              <div className={`grid gap-2 ${stringGridCols}`}>
                {activeTuning.strings.map((str, idx) => {
                  const isSelected = idx === selectedStringIdx;
                  return (
                    <button
                      key={`${str.label}-${str.note}`}
                      type="button"
                      onClick={() => playReferenceTone(str.frequencyHz, idx)}
                      className={`rounded-xl border p-2 text-center ${
                        isSelected
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] text-slate-400">{str.label}</div>
                      <div className="text-base font-bold">{str.note}</div>
                      <div className="text-[10px] text-slate-500">
                        {str.frequencyHz.toFixed(1)} Hz
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold tabular-nums">
                    {pitchReading ? pitchReading.noteName : selectedString.note}
                  </div>
                  <div className="text-xs text-slate-400">
                    {pitchReading
                      ? `${pitchReading.frequencyHz.toFixed(1)} Hz · ${
                          pitchReading.cents > 0 ? `+${pitchReading.cents}` : pitchReading.cents
                        } cents`
                      : `Referencia seleccionada: ${selectedString.frequencyHz.toFixed(1)} Hz`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={toggleMicrophone}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                    micEnabled
                      ? 'bg-rose-500 text-white hover:bg-rose-400'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  {micEnabled ? 'Apagar micrófono' : 'Activar micrófono'}
                </button>
              </div>

              {micError && <div className="text-xs text-rose-400">{micError}</div>}

              <div className="grid grid-cols-[1fr_56px] items-center gap-4">
                <div className="space-y-2">
                  <div
                    ref={hBarTrackRef}
                    className="relative flex h-5 w-full items-center justify-center rounded-full bg-slate-800"
                  >
                    <div className="h-5 w-0.5 bg-emerald-400/80" />
                    <div
                      ref={hKnobRef}
                      style={{ opacity: 0, transform: 'translate3d(0px, -50%, 0)' }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -ml-3 h-6 w-6 rounded-full border-2 border-slate-950 will-change-transform"
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>♭ Bajo (-50¢)</span>
                    <span className={isInTune ? 'font-semibold text-emerald-400' : ''}>
                      {isInTune ? 'Afinado' : '0¢'}
                    </span>
                    <span>Alto (+50¢) ♯</span>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500">♯</span>
                  <div
                    ref={vBarTrackRef}
                    className="relative flex h-28 w-4 items-center justify-center rounded-full bg-slate-800"
                  >
                    <div className="h-0.5 w-4 bg-emerald-400/80" />
                    <div
                      ref={vKnobRef}
                      style={{ opacity: 0, transform: 'translate3d(-50%, 0px, 0)' }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -mt-2 h-4 w-4 rounded-full border-2 border-slate-950 will-change-transform"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">♭</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};