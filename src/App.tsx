import { useState } from 'react';
import { TreatiseSheet } from './components/TreatiseSheet';
import { MelodicTrainerPage } from './pages/MelodicTrainerPage';
import { RhythmTrainerPage } from './pages/RhythmTrainerPage';

type AppPhase = 'rhythm' | 'melodic' | 'theory';

export function App() {
  const [phase, setPhase] = useState<AppPhase>('rhythm');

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
                  : 'Tratado sistemático de figuras, silencios, subdivisiones, compases y sistemas.'}
            </p>
          </div>

          <nav
            className="grid grid-cols-3 rounded-xl bg-slate-900 p-1 border border-slate-800 self-start sm:self-auto"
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
        </header>

        {phase === 'rhythm' && <RhythmTrainerPage />}
        {phase === 'melodic' && <MelodicTrainerPage />}
        {phase === 'theory' && <TreatiseSheet />}
      </div>
    </div>
  );
}

export default App;