/**
 * Sound cues from the walker to the soundscape: one-shots, and whether they
 * are in water. Plain module state rather than React state: cues arrive
 * mid-frame and must not re-render anything.
 */
import type { Cue } from '../physics/gait.ts'

type Listener = (cue: Cue) => void
const listeners = new Set<Listener>()

export function emit(cue: Cue): void {
  for (const listener of listeners) listener(cue)
}

// Whether the walker is standing in water; updated by the walker each frame.
let wet = false

/** Records whether the walker is in water. */
export function immerse(inWater: boolean): void {
  wet = inWater
}

/** True while the walker stands in water: the rustle of the trees is not heard there. */
export function immersed(): boolean {
  return wet
}

/** Subscribes; returns the unsubscribe. */
export function listen(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
