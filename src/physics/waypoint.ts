// Remembers where the walker stood, so a reload puts them back there. No React.
import type { Extent } from '../street/site.ts'

/** Where the walker is and which way they look. Metres from the site centre, radians. */
export interface Waypoint {
  east: number
  north: number
  yaw: number
  pitch: number
}

const KEY = 'waypoint'
/** Milliseconds between saves while walking. Leaving the page saves too, so this only covers crashes. */
export const SAVE_EVERY = 60_000

type Store = Pick<Storage, 'getItem' | 'setItem'>

export function remember(waypoint: Waypoint, store: Store = localStorage) {
  try {
    store.setItem(KEY, JSON.stringify(waypoint))
  } catch {
    // Private windows may refuse storage; the walk goes on without a memory.
  }
}

/**
 * The remembered waypoint, or null if there is none or it cannot be used:
 * unreadable, or outside the slab (the map's size may have changed since).
 */
export function recall(extent: Extent, store: Store = localStorage): Waypoint | null {
  try {
    const { east, north, yaw, pitch } = JSON.parse(store.getItem(KEY) ?? 'null') ?? {}
    const usable =
      [east, north, yaw, pitch].every(Number.isFinite) &&
      Math.abs(east) <= extent.width / 2 &&
      Math.abs(north) <= extent.length / 2
    return usable ? { east, north, yaw, pitch } : null
  } catch {
    return null
  }
}
