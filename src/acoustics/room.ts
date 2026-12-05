/**
 * A small tin room: a short synthetic convolution reverb whose wet level
 * crossfades in while the walker is inside a shack. Dry always passes.
 */

const DECAY = 0.32 // seconds of tail: a shack a few metres across with hard walls
const SETTLE = 0.15 // seconds for the crossfade on stepping in or out
const WET = 0.55
// Panel resonances that colour the tail, so it rings like sheet metal rather than plaster.
const RINGS = [740, 1330, 2210]

/** Exponentially decaying noise with a few damped panel modes mixed in; stereo, decorrelated. */
function impulse(context: BaseAudioContext): AudioBuffer {
  const length = Math.floor(context.sampleRate * DECAY)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    const phase = Math.random() * Math.PI * 2
    for (let i = 0; i < length; i++) {
      const t = i / context.sampleRate
      let ring = 0
      for (const f of RINGS) ring += Math.sin(2 * Math.PI * f * t + phase)
      const tail = Math.exp((-6.9 * t) / DECAY) // -60 dB at the end
      data[i] = ((Math.random() * 2 - 1) * 0.7 + (ring / RINGS.length) * 0.3) * tail
    }
  }
  return buffer
}

export class Room {
  /** Connect sounds that should take on the room here. */
  readonly input: GainNode
  private wet: GainNode

  private context: AudioContext

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.input = context.createGain()
    this.wet = context.createGain()
    this.wet.gain.value = 0
    const convolver = context.createConvolver()
    convolver.buffer = impulse(context)
    this.input.connect(destination)
    this.input.connect(convolver).connect(this.wet).connect(destination)
  }

  enclose(inside: boolean): void {
    this.wet.gain.setTargetAtTime(inside ? WET : 0, this.context.currentTime, SETTLE)
  }
}
