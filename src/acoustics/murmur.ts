/**
 * A crowd talking in the distance: one recorded loop from a Chinese pedestrian
 * street, played low and dulled so no single voice is near, at the level
 * `hubbub.ts` gives for where the walker is.
 * Kept as WAV, not MP3: MP3's start padding would put a gap in the loop. At 11 kHz,
 * since the low-pass removes everything a higher rate would keep.
 */

const SETTLE = 0.6 // seconds: climbing or stepping indoors fades it, not cuts it
const DISTANCE = 1800 // Hz low-pass: far voices lose their consonants first

export class Murmur {
  private context: AudioContext
  private gain: GainNode
  private dull: BiquadFilterNode
  private source: AudioBufferSourceNode | null = null
  private closed = false

  constructor(context: AudioContext, destination: AudioNode) {
    this.context = context
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.dull = context.createBiquadFilter()
    this.dull.type = 'lowpass'
    this.dull.frequency.value = DISTANCE
    this.dull.connect(this.gain).connect(destination)
    void this.load()
  }

  private async load(): Promise<void> {
    const url = `${import.meta.env.BASE_URL}sounds/crowd.wav`
    try {
      const response = await fetch(url)
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
      if (this.closed) return
      this.source = this.context.createBufferSource()
      this.source.buffer = buffer
      this.source.loop = true
      this.source.connect(this.dull)
      // A random start point, so the loop's seam is not heard at the same moment every visit.
      this.source.start(0, Math.random() * buffer.duration)
    } catch (error) {
      // Without the loop the street is quieter, not broken.
      console.warn(`sound ${url} did not load`, error)
    }
  }

  /** Sets the chatter's level, 0 to BED. */
  set(level: number): void {
    this.gain.gain.setTargetAtTime(level, this.context.currentTime, SETTLE)
  }

  close(): void {
    this.closed = true
    this.source?.stop()
    this.gain.disconnect()
  }
}
