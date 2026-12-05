/**
 * One way the store speaker's sound reaches the ear, the direct line or a
 * bounce off a facade: delayed by its length at the speed of sound, dulled by
 * the air, made quieter with distance, and placed in space by an HRTF panner.
 * Because the delay follows the path smoothly, a walker or glider moving
 * toward or away from the source hears it Doppler-shifted, as in the air.
 */

import { air, SOUND } from './reflections.ts'

const LONGEST = 0.6 // s of delay: a 200 m path, longer than any echo kept
const GLIDE = 0.06 // s; how fast the delay follows the path. Short enough to track a
// glider, long enough that frame-to-frame jitter does not warble the pitch.
const SETTLE = 0.05 // s for level and position
// Diffuse-field equalisation: Chrome's HRTF set dulls the treble by 2–3 dB averaged over
// directions (measured on noise), so a shelf gives it back and a near speaker sounds as released.
const DIFFUSE = { frequency: 5000, gain: 2 }

export class Ray {
  readonly input: DelayNode
  /** which wall this ray is bouncing off, or null for the direct sound */
  wall: number | null = null
  private context: AudioContext
  private filter: BiquadFilterNode
  private shelf: BiquadFilterNode
  private gain: GainNode
  private panner: PannerNode

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.input = new DelayNode(context, { maxDelayTime: LONGEST })
    this.filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 20000 })
    this.shelf = new BiquadFilterNode(context, { type: 'highshelf', ...DIFFUSE })
    this.gain = new GainNode(context, { gain: 0 })
    // Distance is handled here, by `gain`; the panner only places the sound.
    this.panner = new PannerNode(context, {
      panningModel: 'HRTF',
      distanceModel: 'linear',
      rolloffFactor: 0,
    })
    this.input
      .connect(this.filter)
      .connect(this.shelf)
      .connect(this.gain)
      .connect(this.panner)
      .connect(destination)
  }

  /**
   * Aims the ray: `offset` is where the sound arrives from, relative to the
   * ear, in three.js axes (x east, y up, z south); `path` its length in m.
   * `fresh` jumps the delay instead of gliding, for a ray that has just
   * switched walls: its level is brought up from silence so the jump is not heard.
   */
  aim(offset: [number, number, number], path: number, level: number, fresh = false): void {
    const now = this.context.currentTime
    // Rounded to a whole sample: a delay between samples is read by linear interpolation, which
    // costs 2–4 dB above 10 kHz. In motion it still glides through fractions, so Doppler is kept.
    const rate = this.context.sampleRate
    const delay = Math.round(Math.min(LONGEST, path / SOUND) * rate) / rate
    if (fresh) {
      this.gain.gain.cancelScheduledValues(now)
      this.gain.gain.setValueAtTime(0, now)
      this.input.delayTime.cancelScheduledValues(now)
      this.input.delayTime.setValueAtTime(delay, now)
    } else this.input.delayTime.setTargetAtTime(delay, now, GLIDE)
    this.filter.frequency.setTargetAtTime(air(path), now, SETTLE)
    this.gain.gain.setTargetAtTime(level, now, SETTLE)
    const [x, y, z] = offset
    this.panner.positionX.setTargetAtTime(x, now, SETTLE)
    this.panner.positionY.setTargetAtTime(y, now, SETTLE)
    this.panner.positionZ.setTargetAtTime(z, now, SETTLE)
  }

  silence(): void {
    this.gain.gain.setTargetAtTime(0, this.context.currentTime, SETTLE)
  }
}

/** A street canyon's tail: two seconds of decaying, darkening noise, different in each ear. */
export function canyon(context: AudioContext): ConvolverNode {
  const seconds = 1.6
  const length = Math.floor(context.sampleRate * seconds)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < length; i++) {
      const t = i / context.sampleRate
      // A one-pole low-pass whose cutoff falls over the tail: glass and concrete keep the mids.
      const k = 0.5 * Math.exp(-t * 1.5)
      smooth += k * (Math.random() * 2 - 1 - smooth)
      data[i] = smooth * Math.exp(-t * 3.2)
    }
  }
  return new ConvolverNode(context, { buffer })
}
