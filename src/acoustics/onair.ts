/**
 * What the store loudspeaker is doing, for the page and the debug views: the
 * song, whether it is actually sounding, and where in the song it is. Written
 * by loudspeaker.ts; no Web Audio here, so the page may read it freely.
 */
import type { Track } from './catalogue.ts'

export type Transport = 'idle' | 'loading' | 'playing' | 'blocked'

class OnAir {
  /** the song due at the nearest speaker in reach, or null */
  track: Track | null = null
  transport: Transport = 'idle'
  /** s into the song, as the player reports it */
  position = 0
  /** the speaker's linear level at the listener, after distance */
  level = 0
  private listeners = new Set<() => void>()

  /** True while a song is due and the player is producing it. */
  get sounding(): boolean {
    return this.transport === 'playing'
  }

  /** Changes the song shown; the credit line re-renders only then. */
  show(track: Track | null): void {
    if (track === this.track) return
    this.track = track
    for (const listener of this.listeners) listener()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

export const onAir = new OnAir()
