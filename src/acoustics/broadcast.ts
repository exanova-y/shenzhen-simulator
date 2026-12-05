/**
 * The public security announcement from the loudspeaker post: a recording of
 * Huaqiangbei's own, replayed on the street's five-minute cycle (`airtime.ts`).
 * The clip is started at the right offset whenever the cycle says it is on air,
 * so arriving mid-broadcast hears the middle of it. Placed by level and stereo pan.
 */
import { onAir, type Reception } from './airtime.ts'

const URL = `${import.meta.env.BASE_URL}sounds/psa.mp3`
const SETTLE = 0.1 // seconds for level and pan to follow the walker, so steps do not click
// A horn loudspeaker has no bass and a hard midrange; the recording already has the
// street's echo in it, so only the very bottom is taken off.
const HORN_FLOOR = 180 // Hz

export class Broadcast {
  private context: AudioContext
  private level: GainNode
  private place: StereoPannerNode
  private clip: AudioBuffer | null = null
  private source: AudioBufferSourceNode | null = null
  private began = -1 // context time at which sound first ran, the cycle's zero
  private input: AudioNode

  constructor(context: AudioContext, out: AudioNode) {
    this.context = context
    this.level = context.createGain()
    this.level.gain.value = 0
    this.place = context.createStereoPanner()
    const floor = context.createBiquadFilter()
    floor.type = 'highpass'
    floor.frequency.value = HORN_FLOOR
    floor.connect(this.level).connect(this.place).connect(out)
    this.input = floor
    void this.load()
  }

  private async load(): Promise<void> {
    try {
      const response = await fetch(URL)
      this.clip = await this.context.decodeAudioData(await response.arrayBuffer())
    } catch (error) {
      // A missing announcement leaves the post silent, not the street broken.
      console.warn(`sound ${URL} did not load`, error)
    }
  }

  /** Called every frame with where the walker hears the post from. */
  hear({ level, pan }: Reception): void {
    const now = this.context.currentTime
    this.level.gain.setTargetAtTime(level, now, SETTLE)
    this.place.pan.setTargetAtTime(pan, now, SETTLE)
    if (this.context.state !== 'running' || !this.clip) return
    if (this.began < 0) this.began = now
    const offset = onAir(now - this.began, this.clip.duration)
    if (offset === null || this.source) return
    const source = this.context.createBufferSource()
    source.buffer = this.clip
    source.connect(this.input)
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
