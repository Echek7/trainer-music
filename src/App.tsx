import { useState } from 'react';
import { MetronomeTunerModal } from './components/MetronomeTunerModal';
import { TreatiseSheet } from './components/TreatiseSheet';
import { HarmonicTrainerPage } from './pages/HarmonicTrainerPage';
import { MelodicTrainerPage } from './pages/MelodicTrainerPage';
import { RhythmTrainerPage } from './pages/RhythmTrainerPage';

type AppPhase = 'rhythm' | 'melodic' | 'harmony' | 'theory';

export function App() {
  const [phase, setPhase] = useState<AppPhase>('rhythm');
  const [tunerOpen, setTunerOpen] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              Entrenador Musical
            </h1>
            <p className="text-sm text-slate-400">
              {phase === 'rhythm'
                ? 'Escucha, sigue el ritmo y practica con el metrónomo.'
                : phase === 'melodic'
                  ? 'Practica escalas, modos e intervalos con guitarra y piano.'
                  : phase === 'harmony'
                    ? 'Explora progresiones, acordes y sugerencias armónicas en guitarra y piano.'
                    : 'Tratado sistemático de figuras, silencios, subdivisiones, compases y sistemas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <nav
              className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-slate-900 p-1 border border-slate-800"
              aria-label="Secciones de práctica"
            >
              <button
                type="button"
                onClick={() => setPhase('rhythm')}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  phase === 'rhythm'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Ritmo
              </button>
              <button
                type="button"
                onClick={() => setPhase('melodic')}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  phase === 'melodic'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Melodía
              </button>
              <button
                type="button"
                onClick={() => setPhase('harmony')}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  phase === 'harmony'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Armonía
              </button>
              <button
                type="button"
                onClick={() => setPhase('theory')}
                className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  phase === 'theory'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Teoría
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setTunerOpen(true)}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-amber-300 transition hover:border-amber-400/60 hover:bg-slate-800"
            >
              Metrónomo / Afinador
            </button>
          </div>
        </header>

        {phase === 'rhythm' && <RhythmTrainerPage />}
        {phase === 'melodic' && <MelodicTrainerPage />}
        {phase === 'harmony' && <HarmonicTrainerPage />}
        {phase === 'theory' && <TreatiseSheet />}

        <MetronomeTunerModal
          open={tunerOpen}
          onClose={() => setTunerOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;