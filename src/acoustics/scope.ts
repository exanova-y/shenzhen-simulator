/**
 * Taps on the store speaker's chain for the on-screen scopes (Spectrogram.tsx,
 * Oscilloscope.tsx): the song as released, before any filter, and as it reaches
 * the ear, after the street PA, the air and the echoes. Null until audio runs.
 * Analysers only listen: they are not connected onward, so they change nothing heard.
 */
export const scope = {
  dry: null as AnalyserNode | null,
  wet: null as AnalyserNode | null,
}

export const FFT = 2048

/** An analyser listening to `node`. */
export function tap(context: BaseAudioContext, node: AudioNode): AnalyserNode {
  const analyser = new AnalyserNode(context, { fftSize: FFT, smoothingTimeConstant: 0.6 })
  node.connect(analyser)
  return analyser
}
