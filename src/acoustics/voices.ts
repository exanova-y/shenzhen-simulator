/**
 * Recorded speech (`pnpm cast`, ElevenLabs): the lakeside pair's lines, played from
 * where they sit, and the scooter riders' Mandarin shouts. A line with no take
 * stays silent here; the caller can fall back to the browser's synthesiser.
 */
import { RECORDED, takeFile, type Voice } from '../street/diction.ts'
import type { Utterance } from '../street/timeline.ts'
import type { Reception, Source } from './airtime.ts'

const SETTLE = 0.1 // seconds for level and pan to follow the walker
const NEAR = 3 // metres; a shout closer than this is at full level
const SHOUT = 0.9 // linear gain of a shout at NEAR

/** Two people talking at a normal pitch, sitting on the coping: lost in the street by 30 m. */
export const TALK: Source = { height: 0.9, peak: 0.85, near: 2, reach: 30 }

export class Voices {
  private context: AudioContext
  private out: AudioNode
  private level: GainNode
  private place: StereoPannerNode
  private takes = new Map<string, AudioBuffer>()
  private line: { id: number; source: AudioBufferSourceNode | null } | null = null
  private shouted: Partial<Record<Voice, AudioBufferSourceNode | null>> = {}

  constructor(context: AudioContext, out: AudioNode) {
    this.context = context
    this.out = out
    this.level = context.createGain()
    this.level.gain.value = 0
    this.place = context.createStereoPanner()
    this.level.connect(this.place).connect(out)
    // Every take is loaded up front: they are short, and a line must start on its cue.
    for (const voice of Object.keys(RECORDED) as Voice[])
      for (const text of Object.keys(RECORDED[voice])) void this.load(takeFile(voice, text))
  }

  private async load(file: string): Promise<void> {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sounds/${file}`)
      this.takes.set(file, await this.context.decodeAudioData(await response.arrayBuffer()))
    } catch (error) {
      console.warn(`take ${file} did not load`, error)
    }
  }

  private start(file: string, into: AudioNode, offset = 0): AudioBufferSourceNode | null {
    const take = this.takes.get(file)
    if (!take || offset >= take.duration || this.context.state !== 'running') return null
    const source = this.context.createBufferSource()
    source.buffer = take
    source.connect(into)
    source.start(this.context.currentTime, offset)
    return source
  }

  /**
   * Called every frame with the lakeside line being said (or null) and where its
   * speaker is heard from. Arriving mid-line picks the take up where the line has got to.
   */
  converse(said: Utterance | null, { level, pan }: Reception): void {
    const now = this.context.currentTime
    this.level.gain.setTargetAtTime(level, now, SETTLE)
    this.place.pan.setTargetAtTime(pan, now, SETTLE)
    if (said?.id === this.line?.id && this.line?.source) return
    if (said?.id !== this.line?.id) this.line?.source?.stop()
    if (!said || said.speaker === 'jensen') {
      this.line = null
      return
    }
    // Not yet loaded or suspended: try again next frame, from further in.
    const source = this.start(takeFile(said.speaker, said.text), this.level, said.elapsed)
    this.line = { id: said.id, source }
  }

  /** A take by `voice` (a rider's shout, the walker's own words) `distance` metres off; false if it has none to play. */
  shout(text: string, distance: number, voice: Voice = 'rider'): boolean {
    const file = takeFile(voice, text)
    if (!this.takes.has(file)) return false
    const gain = this.context.createGain()
    gain.gain.value = SHOUT * Math.min(1, NEAR / Math.max(distance, 0.1))
    gain.connect(this.out)
    // One at a time per voice: a new shout cuts off that voice's last.
    this.shouted[voice]?.stop()
    this.shouted[voice] = this.start(file, gain)
    return true
  }

  close(): void {
    this.line?.source?.stop()
    for (const source of Object.values(this.shouted)) source?.stop()
  }
}
