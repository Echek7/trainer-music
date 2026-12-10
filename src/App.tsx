import { useState } from 'react';
import { MelodicTrainerPage } from './pages/MelodicTrainerPage';
import { RhythmTrainerPage } from './pages/RhythmTrainerPage';

type AppPhase = 'rhythm' | 'melodic';

export function App() {
  const [phase, setPhase] = useState<AppPhase>('rhythm');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              Rhythm Trainer
            </h1>
            <p className="text-sm text-slate-400">
              {phase === 'rhythm'
                ? 'Listen, follow the live notation, and internalize each rhythmic figure.'
                : 'Practice scales, modes, and melodic intervals with Guitar & Piano sync.'}
            </p>
          </div>

          <nav
            className="grid grid-cols-2 rounded-xl bg-slate-900 p-1 border border-slate-800 self-start sm:self-auto"
            aria-label="Training phase"
          >
            <button
              type="button"
              onClick={() => setPhase('rhythm')}
              className={`min-h-[42px] rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                phase === 'rhythm'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Phase 1 · Rhythm
            </button>
            <button
              type="button"
              onClick={() => setPhase('melodic')}
              className={`min-h-[42px] rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                phase === 'melodic'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Phase 2 · Melodic
            </button>
          </nav>
        </header>

        {phase === 'rhythm' ? <RhythmTrainerPage /> : <MelodicTrainerPage />}
      </div>
    </div>
  );
}

export default App;
