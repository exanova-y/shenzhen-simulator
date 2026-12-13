/**
 * One-shot sound cues from the street to the soundscape. Plain listener sets rather than React state: cues arrive
 * mid-frame and must not re-render anything.
 */
import type { Cue } from '../physics/gait.ts'
import type { Alarm } from '../physics/swerve.ts'

/** A broadcast with no memory: emit reaches whoever is listening now. */
function channel<T>() {
  const listeners = new Set<(item: T) => void>()
  return {
    emit(item: T): void {
      for (const listener of listeners) listener(item)
    },
    /** Subscribes; returns the unsubscribe. */
    listen(listener: (item: T) => void): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** The walker's own feet. */
const feet = channel<Cue>()
export const emit = feet.emit
export const listen = feet.listen

/** Scooter horns and their riders' shouts. */
export const alarms = channel<Alarm>()

/** A recorded line said by someone in the crowd, `distance` metres from the walker. */
export const voices = channel<{ line: string; distance: number }>()

/** An octobot's chirp (a clip name in takes.ts SPOKEN), `distance` metres from the walker. */
export const chirps = channel<{ clip: string; distance: number }>()

/** A bump said aloud by an unrecorded walker: synthesised, at `pitch`, `distance` metres off. */
export const outcries = channel<{ line: string; distance: number; pitch: number }>()
