/**
 * A phone's loudspeaker playing a TikTok feed: the clip a nearby guard is on,
 * started at the right offset, through a chain that sounds like a 15 mm driver
 * at full volume. Fades with distance; silent past REACH.
 */
import { songs } from './pop.ts'

/** What the scene reports: the nearest audible clip, or null. */
export interface Playing {
  /** changes whenever a new clip starts: guard, stint and clip */
  key: string
  song: number
  /** s into the clip */
  offset: number
  /** m from the listener to the phone */
  distance: number
}

const REACH = 25 // m; a phone speaker on a windy roof carries no further
const NEAR = 2 // m within which it plays at full level
const LEVEL = 0.35
const SETTLE = 0.08 // s for gain changes, so steps toward the guard do not click

export class Speaker {
  private context: AudioContext
  private input: GainNode
  private source: AudioBufferSourceNode | null = null
  private playing: string | null = null
  private buffers: AudioBuffer[] = []

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.input = context.createGain()
    this.input.gain.value = 0
    // No bass below the driver's resonance, a presence bump, no air above 4.5 kHz.
    const low = context.createBiquadFilter()
    low.type = 'highpass'
    low.frequency.value = 700
    const bump = context.createBiquadFilter()
    bump.type = 'peaking'
    bump.frequency.value = 2500
    bump.gain.value = 6
    const high = context.createBiquadFilter()
    high.type = 'lowpass'
    high.frequency.value = 4500
    // Phones limit hard to stay loud without tearing the cone: everything comes out at one level.
    const squash = context.createDynamicsCompressor()
    squash.threshold.value = -36
    squash.ratio.value = 16
    squash.knee.value = 4
    squash.attack.value = 0.002
    squash.release.value = 0.08
    const makeup = context.createGain()
    makeup.gain.value = 2.5
    this.input
      .connect(low)
      .connect(bump)
      .connect(high)
      .connect(squash)
      .connect(makeup)
      .connect(destination)
    void songs().then((buffers) => (this.buffers = buffers))
  }

  /** Called every frame with the nearest clip, or null for silence. */
  set(now: Playing | null): void {
    const audible = now && now.distance < REACH ? now : null
    const level = audible ? LEVEL * Math.min(1, NEAR / Math.max(NEAR, audible.distance)) : 0
    this.input.gain.setTargetAtTime(level, this.context.currentTime, SETTLE)
    if (audible?.key === this.playing) return
    this.source?.stop()
    this.source = null
    this.playing = null
    const buffer = audible && this.buffers[audible.song]
    if (!audible || !buffer) return
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.connect(this.input)
    source.start(this.context.currentTime, Math.min(audible.offset, buffer.duration - 0.05))
    this.source = source
    this.playing = audible.key
  }

  close(): void {
    this.source?.stop()
  }
}
