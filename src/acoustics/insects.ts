/**
 * Cicadas and crickets: a recorded loop of each, always running, its level and
 * stereo position set every frame by how near the trees and shrubs are
 * (chorus.ts). Silent away from the planting.
 */
import type { Reception } from './airtime.ts'

const TAKES = { cicada: 3, cricket: 2 }
const SETTLE = 0.25 // s; a chorus swells as you walk up to it, it does not step

type Kind = keyof typeof TAKES

class Layer {
  private context: AudioContext
  private gain: GainNode
  private panner: StereoPannerNode
  private source: AudioBufferSourceNode | null = null
  private last: Reception = { level: 0, pan: 0 }

  constructor(context: AudioContext, out: AudioNode, kind: Kind) {
    this.context = context
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.panner = context.createStereoPanner()
    this.gain.connect(this.panner).connect(out)
    // One take per visit, drawn at random: the street does not always sound the same.
    const take = 1 + Math.floor(Math.random() * TAKES[kind])
    void this.load(`${import.meta.env.BASE_URL}sounds/${kind}-${take}.wav`)
  }

  private async load(url: string): Promise<void> {
    try {
      const buffer = await this.context.decodeAudioData(await (await fetch(url)).arrayBuffer())
      const source = this.context.createBufferSource()
      source.buffer = buffer
      // The loops are cut to join seamlessly; start partway in so two visits differ.
      source.loop = true
      source.connect(this.gain)
      source.start(0, Math.random() * buffer.duration)
      this.source = source
    } catch (error) {
      // A missing loop quiets the planting; it does not stop the street.
      console.warn(`sound ${url} did not load`, error)
    }
  }

  set({ level, pan }: Reception): void {
    // Steps finer than these are inaudible, and each change schedules automation.
    if (Math.abs(level - this.last.level) < 0.004 && Math.abs(pan - this.last.pan) < 0.02) return
    this.last = { level, pan }
    const now = this.context.currentTime
    this.gain.gain.setTargetAtTime(level, now, SETTLE)
    this.panner.pan.setTargetAtTime(pan, now, SETTLE)
  }

  close(): void {
    this.source?.stop()
  }
}

export class Insects {
  private cicadas: Layer
  private crickets: Layer

  constructor(context: AudioContext, out: AudioNode) {
    this.cicadas = new Layer(context, out, 'cicada')
    this.crickets = new Layer(context, out, 'cricket')
  }

  set(cicadas: Reception, crickets: Reception): void {
    this.cicadas.set(cicadas)
    this.crickets.set(crickets)
  }

  close(): void {
    this.cicadas.close()
    this.crickets.close()
  }
}
