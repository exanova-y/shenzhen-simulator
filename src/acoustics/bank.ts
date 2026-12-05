/**
 * Recorded one-shots: a few takes of each sound, decoded once and replayed.
 * Picking a different take each time and nudging its speed keeps a run of
 * steps from sounding like one sample on repeat.
 */
import { envelope, jitter } from './noise.ts'

export interface Shot {
  /** linear gain */
  gain: number
  /** playback speed; below 1 is lower and longer */
  rate?: number
  /** seconds to cut the take to, faded out; the whole take when omitted */
  limit?: number
}

const SPEED_SPREAD = 0.06 // ±6 %: about a semitone, heard as a different footfall, not a different shoe

export class Bank {
  private takes = new Map<string, AudioBuffer[]>()
  private last = new Map<string, number>()
  private context: BaseAudioContext

  constructor(context: BaseAudioContext) {
    this.context = context
  }

  /** Fetches and decodes the takes of one sound. A take that fails to load is left out. */
  async load(name: string, urls: string[]): Promise<void> {
    const decoded = await Promise.all(
      urls.map(async (url) => {
        try {
          const response = await fetch(url)
          return await this.context.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
          // A missing clip leaves that sound quieter or silent, not the street broken.
          console.warn(`sound ${url} did not load`, error)
          return null
        }
      }),
    )
    this.takes.set(
      name,
      decoded.filter((buffer) => buffer !== null),
    )
  }

  /** Plays a random take into `out`, never the same one twice running. False if none is loaded. */
  play(name: string, out: AudioNode, { gain, rate = 1, limit }: Shot): boolean {
    const takes = this.takes.get(name)
    if (!takes?.length) return false
    let index = Math.floor(Math.random() * takes.length)
    if (takes.length > 1 && index === this.last.get(name)) index = (index + 1) % takes.length
    this.last.set(name, index)

    const source = this.context.createBufferSource()
    source.buffer = takes[index]
    source.playbackRate.value = jitter(rate, SPEED_SPREAD)
    const length = Math.min(limit ?? Infinity, takes[index].duration / source.playbackRate.value)
    // The envelope only shapes a cut-short take; a whole one keeps its own decay.
    const level = limit ? envelope(this.context, gain, 0.004, length) : this.context.createGain()
    if (!limit) level.gain.value = gain
    source.connect(level).connect(out)
    source.start()
    source.stop(this.context.currentTime + length + 0.02)
    return true
  }
}
