# Rhythm Trainer — Master Specification

## Overview
**Rhythm Trainer** is a modular React + TypeScript + Tailwind CSS web application for musicians, built in three progressive phases on top of a sample-accurate Web Audio API lookahead engine.

---

## Architecture & Folder Structure
- `src/types/` — Shared TypeScript types/interfaces for rhythm, scales, modes, patterns, chords, and charts.
- `src/data/` — Pure data files and catalogs (no UI or audio code).
  - `scalesAndModes.ts` (Phase 2)
  - `melodicPatterns.ts` (Phase 2)
  - `harmonicSuggestions.ts` (Phase 3)
  - `chordCharts.ts` (Phase 3)
- `src/audio/` — Web Audio API lookahead scheduler and synth/click sound engine (no React UI components).
- `src/visualization/` — Visual renderers (notation, fretboard, keyboard, chord grid).
- `src/components/` — Reusable UI controls.
- `src/pages/` — Page-level views.

---

## Web Audio API Core (`src/audio/`)
- **Lookahead Scheduler**: Schedules events ahead onto `AudioContext.currentTime` (rather than relying on `setInterval` alone for musical timing).
- **Tempo & Meter**: Supports `40`–`200` BPM, time signatures `2/4`, `3/4`, `4/4`, `6/8`, and `tapTempo()`.
- **Safe Initialization**: Resumes `AudioContext` on user interaction.
- **Sound Generators**:
  1. `playMetronomeClick`: Distinct higher pitch on beat 1 and lower pitch on remaining beats.
  2. `playSynthTone`: Clean oscillator accepting frequency (Hz), duration (seconds), and rest/silence handling for Phase 1 rhythm beeps and Phase 2/3 pitched notes/chords.

---

## Roadmap
- **Step 1 (Current)**: Project setup, modular folder structure, shared data models for Phases 1–3, Git initialization, and minimal testable Web Audio API clock/synth engine.
- **Phase 1**: Rhythm trainer UI, rhythmic figures/rests (`quarter`, `eighth`, `sixteenth`, dotted notes, rests), and rhythmic notation/playback.
- **Phase 2**: Scales, modes, and melodic patterns (relative scale-degree sequences like `1-2-3`, `2-3-4`, `1-2-3-4`, and interval jumps like `2nds`, `3rds`, `4ths`, `5ths`, `6ths`).
- **Phase 3**: Chord charts and harmonic suggestions (scales/modes, shifted pentatonics, superimposed triads/arpeggios).
