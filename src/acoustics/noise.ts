/** Shared raw material for synthesised one-shots: a noise buffer and a little randomness. */

export const NOISE_SECONDS = 1.5
const buffers = new WeakMap<BaseAudioContext, AudioBuffer>()

/** White noise, made once per context and reused by every sound. */
export function noise(context: BaseAudioContext): AudioBuffer {
  let buffer = buffers.get(context)
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    buffers.set(context, buffer)
  }
  return buffer
}

/** Varies a value by up to ±spread of itself, so repeated sounds are not identical. */
export const jitter = (value: number, spread: number) =>
  value * (1 + (Math.random() * 2 - 1) * spread)

/** An attack-then-decay gain envelope starting now by default. Exponential, so it never clicks. */
export function envelope(
  context: BaseAudioContext,
  peak: number,
  attack: number,
  length: number,
  now = context.currentTime,
): GainNode {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peak, now + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  return gain
}
