import { useCallback, useMemo, useState } from 'react';
import type { ChartChordSlot, Chord, HarmonicOption, NoteName } from '../types/music';
import { getStandardRootForScale, NOTE_TO_SEMITONE } from '../data/scalesAndModes';
import { buildHarmonicOptionsForChord } from '../data/chords';

export interface ActiveVisualizerOverlay {
  sourceOptionId: string;
  label: string;
  kind: HarmonicOption['kind'];
  root: NoteName;
  intervals: number[];
  notes?: string;
}

export function resolveOptionRoot(
  option: HarmonicOption,
  fallbackChord: Chord,
): NoteName {
  const candidateRoot = option.root ?? fallbackChord.root;
  const intervals = option.intervals ?? fallbackChord.intervals;
  const pc = NOTE_TO_SEMITONE[candidateRoot] ?? 0;
  return getStandardRootForScale(pc, intervals);
}

export function useHarmonicSuggestions(selectedSlot: ChartChordSlot | null) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  const options: HarmonicOption[] = useMemo(() => {
    if (!selectedSlot) return [];
    if (selectedSlot.harmonicOptions && selectedSlot.harmonicOptions.length > 0) {
      return selectedSlot.harmonicOptions;
    }
    return buildHarmonicOptionsForChord(selectedSlot.chord);
  }, [selectedSlot]);

  const activeOption: HarmonicOption | null = useMemo(() => {
    if (options.length === 0) return null;
    if (!selectedOptionId) return options[0];
    return options.find((opt) => opt.id === selectedOptionId) ?? options[0];
  }, [options, selectedOptionId]);

  const visualizerOverlay: ActiveVisualizerOverlay | null = useMemo(() => {
    if (!selectedSlot || !activeOption) return null;
    const resolvedRoot = resolveOptionRoot(activeOption, selectedSlot.chord);
    const intervals = activeOption.intervals ?? selectedSlot.chord.intervals;

    return {
      sourceOptionId: activeOption.id,
      label: activeOption.label,
      kind: activeOption.kind,
      root: resolvedRoot,
      intervals,
      notes: activeOption.notes,
    };
  }, [selectedSlot, activeOption]);

  const selectOption = useCallback((optionId: string) => {
    setSelectedOptionId(optionId);
  }, []);

  const resetSelection = useCallback(() => {
    setSelectedOptionId(null);
  }, []);

  return {
    options,
    activeOption,
    visualizerOverlay,
    selectOption,
    resetSelection,
  };
}