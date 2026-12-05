/**
 * The whine of the nearest electric scooter: one recorded loop, louder as the
 * closest rider nears and pitched up with their speed. Only the closest is
 * voiced; a second loop for the next one would mostly double the same hiss.
 */
import { loudness, pitch, type Approach } from './approach.ts'

const SETTLE = 0.15 // seconds for level and pitch to glide between frames

export class Motor {
  private context: AudioContext
  private gain: GainNode
  private source: AudioBufferSourceNode | null = null
  private closed = false

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.gain.connect(destination)
    void this.load()
  }

  private async load(): Promise<void> {
    // Relative to where the app is served, which is not always the site's root.
    const url = `${import.meta.env.BASE_URL}sounds/motor.wav`
    try {
      const response = await fetch(url)
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
      if (this.closed) return
      this.source = this.context.createBufferSource()
      this.source.buffer = buffer
      this.source.loop = true
      this.source.connect(this.gain)
      // A random start point, so the loop's seam is not heard at the same moment every visit.
      this.source.start(0, Math.random() * buffer.duration)
    } catch (error) {
      // Until (or unless) the loop loads, scooters are silent rather than synthesised.
      console.warn(`sound ${url} did not load`, error)
    }
  }

  /** Voices the nearest scooter. */
  set(approach: Approach): void {
    const now = this.context.currentTime
    this.gain.gain.setTargetAtTime(loudness(approach), now, SETTLE)
    this.source?.playbackRate.setTargetAtTime(pitch(approach.speed), now, SETTLE)
  }

  close(): void {
    this.closed = true
    this.source?.stop()
    this.gain.disconnect()
  }
}
