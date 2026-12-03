/** Web Audio: looping ambience with one gain and pan per voice, and one-shot steps and splashes. */
import type { Level, Voice } from './field.ts'
import type { Material } from '../physics/relief.ts'
import { footstep } from './footstep.ts'
import { splash } from './splash.ts'

// Seconds for a gain or pan change to settle about 63 %; long enough that
// walking past a tree swells the sound instead of stepping it.
const GLIDE = 0.25

interface Channel {
  gain: GainNode
  pan: StereoPannerNode
}

export class Mixer {
  private context = new AudioContext()
  private master = this.context.createGain()
  private channels = new Map<Voice, Channel>()

  constructor() {
    this.master.connect(this.context.destination)
  }

  /**
   * Starts a looped clip. A buffer source loops sample-exactly; an <audio loop>
   * element leaves an audible gap at each wrap.
   */
  async play(voice: Voice, url: string): Promise<void> {
    const response = await fetch(url)
    const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = this.context.createGain()
    gain.gain.value = 0
    const pan = this.context.createStereoPanner()
    source.connect(gain).connect(pan).connect(this.master)
    // Random start, so the loop's seam is not always heard at the same moment.
    source.start(0, Math.random() * buffer.duration)
    this.channels.set(voice, { gain, pan })
  }

  set(voice: Voice, { gain, pan }: Level): void {
    const channel = this.channels.get(voice)
    if (!channel) return
    const now = this.context.currentTime
    channel.gain.gain.setTargetAtTime(gain, now, GLIDE)
    channel.pan.pan.setTargetAtTime(pan, now, GLIDE)
  }

  /** A one-shot splash, strength 0–1, through the master gain so mute silences it. */
  splash(strength: number): void {
    if (this.context.state === 'running') splash(this.context, this.master, strength)
  }

  /** A one-shot footstep on a material, through the master gain. */
  footstep(material: Material): void {
    if (this.context.state === 'running') footstep(this.context, this.master, material)
  }

  /** Browsers start audio suspended until the page gets a click or key press. */
  resume(): void {
    if (this.context.state === 'suspended') void this.context.resume()
  }

  mute(muted: boolean): void {
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, GLIDE)
  }

  close(): void {
    void this.context.close()
  }
}
