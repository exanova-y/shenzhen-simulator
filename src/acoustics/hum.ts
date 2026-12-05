/**
 * Mains and inverter hum. China's grid runs at 50 Hz; transformer cores
 * magnetostrict twice per cycle, so the hum sits at 100 Hz with harmonics at
 * 200 and 300. Over it, a faint PWM whine from the inverter's switching.
 */

// Hz and relative level: the fundamental dominates, harmonics fall away.
const PARTIALS: [frequency: number, level: number][] = [
  [100, 1],
  [200, 0.45],
  [300, 0.2],
]
const WHINE: [frequency: number, level: number] = [3900, 0.04]
const CEILING = 0.12 // master level at hum 1: a background presence, not a drone over footsteps
const SETTLE = 0.4 // seconds for level changes to glide

export class Hum {
  private gain: GainNode
  private sources: OscillatorNode[] = []

  private context: AudioContext

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.gain.connect(destination)
    for (const [frequency, level] of PARTIALS) this.tone('sine', frequency, level)
    const whine = this.tone('triangle', ...WHINE)
    // The switching frequency wanders slightly with load, so the whine is not a pure test tone.
    const wobble = context.createOscillator()
    const depth = context.createGain()
    wobble.frequency.value = 0.3
    depth.gain.value = 25
    wobble.connect(depth).connect(whine.frequency)
    wobble.start()
    this.sources.push(wobble)
  }

  private tone(type: OscillatorType, frequency: number, level: number): OscillatorNode {
    const oscillator = this.context.createOscillator()
    const amount = this.context.createGain()
    oscillator.type = type
    oscillator.frequency.value = frequency
    amount.gain.value = level
    oscillator.connect(amount).connect(this.gain)
    oscillator.start()
    this.sources.push(oscillator)
    return oscillator
  }

  /** Loudness 0..1, glided so it never clicks. */
  set(level: number): void {
    const clamped = Math.min(1, Math.max(0, level))
    this.gain.gain.setTargetAtTime(clamped * CEILING, this.context.currentTime, SETTLE)
  }

  close(): void {
    for (const source of this.sources) source.stop()
    this.gain.disconnect()
  }
}
