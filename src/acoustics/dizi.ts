/**
 * The old man's dizi: a recorded cover of the Butterfly Lovers theme, replayed round
 * after round on the clock (`recital.ts`) and placed by level and stereo pan. Started
 * at the right offset whenever a round is due, so walking up mid-tune hears the middle.
 */
import type { Reception } from './airtime.ts'
import { playing, RECORDING } from './recital.ts'

const URL = `${import.meta.env.BASE_URL}sounds/${RECORDING}`
const SETTLE = 0.1 // seconds for level and pan to follow the walker, so steps do not click
const TAIL = 0.5 // seconds

export class Dizi {
  private context: AudioContext
  private level: GainNode
  private place: StereoPannerNode
  private clip: AudioBuffer | null = null
  private source: AudioBufferSourceNode | null = null
  private began = -1 // context time at which sound first ran, the rounds' zero

  constructor(context: AudioContext, out: AudioNode) {
    this.context = context
    this.level = context.createGain()
    this.level.gain.value = 0
    this.place = context.createStereoPanner()
    this.level.connect(this.place).connect(out)
    void this.load()
  }

  private async load(): Promise<void> {
    try {
      const response = await fetch(URL)
      this.clip = await this.context.decodeAudioData(await response.arrayBuffer())
    } catch (error) {
      // A missing recording leaves him miming, not the street broken.
      console.warn(`sound ${URL} did not load`, error)
    }
  }

  /** Called every frame with where the walker hears him from. */
  hear({ level, pan }: Reception): void {
    const now = this.context.currentTime
    this.level.gain.setTargetAtTime(level, now, SETTLE)
    this.place.pan.setTargetAtTime(pan, now, SETTLE)
    if (this.context.state !== 'running' || !this.clip) return
    if (this.began < 0) this.began = now
    const offset = playing(now - this.began, this.clip.duration)
    // A round's last moments are not worth starting: they would pop in as a stray tail.
    if (offset === null || offset > this.clip.duration - TAIL || this.source) return
    const source = this.context.createBufferSource()
    source.buffer = this.clip
    source.connect(this.level)
    source.onended = () => {
      if (this.source === source) this.source = null
    }
    source.start(now, offset)
    this.source = source
  }

  close(): void {
    this.source?.stop()
    this.source = null
  }
}
