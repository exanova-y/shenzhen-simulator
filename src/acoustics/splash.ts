/**
 * A water splash synthesised in Web Audio: a burst of noise whose band sweeps
 * down as the spray falls back, over a short dropping tone for the plop of the
 * body going in. Synthesised rather than sampled so no two strides sound alike
 * and no stream-like bed is left between them.
 */

import { jitter, noise, NOISE_SECONDS } from './noise.ts'

/**
 * Plays one splash into `out`. Strength 0–1: a wading stride is about 0.35, a
 * jump into the canal 1. Stronger splashes are louder, lower and last longer.
 */
export function splash(context: BaseAudioContext, out: AudioNode, strength: number): void {
  const now = context.currentTime
  const length = jitter(0.22 + 0.55 * strength, 0.15)
  const peak = 0.12 + 0.5 * strength

  const spray = context.createBufferSource()
  spray.buffer = noise(context)
  const band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.9
  band.frequency.setValueAtTime(jitter(2600 - 900 * strength, 0.2), now)
  band.frequency.exponentialRampToValueAtTime(jitter(500, 0.2), now + length)
  const envelope = context.createGain()
  envelope.gain.setValueAtTime(0.0001, now)
  envelope.gain.exponentialRampToValueAtTime(peak, now + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + length)
  spray.connect(band).connect(envelope).connect(out)
  spray.start(now, Math.random() * (NOISE_SECONDS - length))
  spray.stop(now + length + 0.05)

  const plop = context.createOscillator()
  plop.frequency.setValueAtTime(jitter(260 + 160 * strength, 0.1), now)
  plop.frequency.exponentialRampToValueAtTime(80, now + 0.14)
  const body = context.createGain()
  body.gain.setValueAtTime(0.0001, now)
  body.gain.exponentialRampToValueAtTime(peak * 0.6, now + 0.008)
  body.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
  plop.connect(body).connect(out)
  plop.start(now)
  plop.stop(now + 0.2)
}
