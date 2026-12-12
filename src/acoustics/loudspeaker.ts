/**
 * The store loudspeaker the walker hears: the song due at the nearest cabinet
 * (street/amplifiers.ts), streamed from public/sounds/music and carried to the
 * ear by propagation.ts. This file is the transport: which song, where in it,
 * and starting it when the browser allows.
 */
import type { Cue } from '../street/audioFilters.ts'
import { onAir } from './onair.ts'
import { Propagation, type Listener } from './propagation.ts'

export type { Listener }

const DRIFT = 2 // s the player may wander from the store's schedule before it is re-cued
const LINGER = 600 // ms the player keeps running after the walker leaves, in case they turn back

// The deployed site streams the music from a Cloudflare R2 bucket (VITE_MUSIC_BASE, set by
// scripts/deploy.ts), because the tracks are not shipped with the site; locally it plays
// public/sounds/music.
const BASE: string = import.meta.env.VITE_MUSIC_BASE ?? `${import.meta.env.BASE_URL}sounds/music/`
const url = (file: string) => `${BASE}${file}`

export class Loudspeaker {
  private player = new Audio()
  private air: Propagation
  private key: string | null = null
  private stopping: ReturnType<typeof setTimeout> | null = null

  constructor(context: AudioContext, destination: AudioNode) {
    this.player.preload = 'auto'
    // The bucket is another origin: without CORS the Web Audio graph would hear only silence.
    this.player.crossOrigin = 'anonymous'
    this.air = new Propagation(context, context.createMediaElementSource(this.player), destination)
    this.player.addEventListener('playing', () => (onAir.transport = 'playing'))
    this.player.addEventListener('waiting', () => (onAir.transport = 'loading'))
  }

  /** Before audio may start: work out the paths (for the echogram) without playing anything. */
  trace(cue: Cue | null, listener: Listener): void {
    this.air.hear(cue, listener)
  }

  /** Called every frame with the nearest cabinet's song, or null when none is in reach. */
  set(cue: Cue | null, listener: Listener): void {
    this.air.hear(cue, listener)
    onAir.level = this.air.level
    onAir.position = this.player.currentTime
    onAir.show(cue?.track ?? null)
    if (!cue) return this.leave()
    if (this.stopping) clearTimeout(this.stopping)
    this.stopping = null
    if (cue.key !== this.key) return this.cue(cue)
    // Back from a hidden tab, or a slow start: rejoin the store's place in the song.
    if (!this.player.paused && Math.abs(this.player.currentTime - cue.at) > DRIFT)
      this.player.currentTime = cue.at
  }

  /** After a click or key press: start a song the browser refused to play without one. */
  retry(): void {
    if (onAir.transport === 'blocked') this.start()
  }

  close(): void {
    this.player.pause()
    this.player.removeAttribute('src')
    this.air.close()
  }

  private cue(cue: Cue): void {
    this.key = cue.key
    onAir.transport = 'loading'
    // A media fragment starts the download at the store's place in the song, not at its top.
    this.player.src = `${url(cue.track.file)}#t=${cue.at.toFixed(1)}`
    this.start()
  }

  private start(): void {
    this.player.play().catch(() => (onAir.transport = 'blocked'))
  }

  private leave(): void {
    if (this.stopping || this.key === null) return
    this.stopping = setTimeout(() => {
      this.player.pause()
      // Forget the song, so coming back re-cues to wherever the store has got to.
      this.key = null
      this.stopping = null
      onAir.transport = 'idle'
    }, LINGER)
  }
}
