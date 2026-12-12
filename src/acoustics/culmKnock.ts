/**
 * Plays a bamboo walkway step (the plan from culmStrike.ts): a short bright
 * click for the heel's contact, then the culm's tube modes as decaying sines,
 * and the neighbour's fainter answer when it rattles. Every node is one-shot.
 * Next agent: reached through footstep.ts as material 'bamboo'; no recording.
 */
import { culmStrike, type Mode } from './culmStrike.ts'
import { envelope, noise, NOISE_SECONDS } from './noise.ts'

const CLICK = { band: 2400, q: 1.5, peak: 0.25, length: 0.012 } // the heel's hard contact

function ring(context: BaseAudioContext, out: AudioNode, modes: Mode[], at: number): void {
  for (const { frequency, decay, peak } of modes) {
    const tone = context.createOscillator()
    tone.frequency.value = frequency
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay)
    tone.connect(gain).connect(out)
    tone.start(at)
    tone.stop(at + decay + 0.02)
  }
}

/** Plays one bamboo step into `out`. Every node is one-shot and stops itself. */
export function culmKnock(context: BaseAudioContext, out: AudioNode): void {
  const now = context.currentTime
  const { modes, rattle } = culmStrike()

  const click = context.createBufferSource()
  click.buffer = noise(context)
  const shape = context.createBiquadFilter()
  shape.type = 'bandpass'
  shape.frequency.value = CLICK.band
  shape.Q.value = CLICK.q
  click
    .connect(shape)
    .connect(envelope(context, CLICK.peak, 0.001, CLICK.length))
    .connect(out)
  click.start(now, Math.random() * (NOISE_SECONDS - CLICK.length))
  click.stop(now + CLICK.length + 0.02)

  ring(context, out, modes, now)
  if (rattle) ring(context, out, rattle.modes, now + rattle.delay)
}
