let sharedAudioContext: AudioContext | null = null;

/**
 * Returns the shared AudioContext, creating it lazily if needed.
 * Safely resumes a suspended context on user interaction.
 */
export async function ensureAudioContext(): Promise<AudioContext> {
  if (!sharedAudioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioContext = new AudioCtx();
  }

  if (sharedAudioContext.state === 'suspended') {
    await sharedAudioContext.resume();
  }

  return sharedAudioContext;
}

/**
 * Returns the current shared AudioContext if already initialized, without creating one.
 */
export function getAudioContext(): AudioContext | null {
  return sharedAudioContext;
}
