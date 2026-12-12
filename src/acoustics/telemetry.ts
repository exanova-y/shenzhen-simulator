/**
 * What the sound model believes right now, for the on-screen debug readout.
 * Plain mutable state: written every frame, read a few times a second.
 */
import type { Cue, Footing } from '../physics/gait.ts'
import type { Cue as Song } from '../street/audioFilters.ts'
import type { Point } from '../street/types.ts'

/** One echo as drawn on the echogram: speaker → bounce on a facade → ear, at a linear level. */
export interface Bounce {
  hit: Point
  path: number
  level: number
}

/** The store speaker's sound field in plan (street x east, y north, m), for the echogram. */
export interface Field {
  /** the walker's ear, and the way they face (radians, 0 north, as camera yaw) */
  ear: Point
  yaw: number
  /** the speaker heard, moved to its nearest copy on the torus, or null when none is in reach */
  source: Point | null
  /** the direct sound's linear level */
  level: number
  bounces: Bounce[]
}

export const telemetry = {
  footing: null as Footing,
  /** horizontal m/s */
  speed: 0,
  running: false,
  /** the last cue sounded, how many so far, and when (ms, performance.now) */
  cue: null as Cue | null,
  count: 0,
  at: 0,
  /** the audio context's state: sounds are dropped unless it is running */
  audio: 'closed' as AudioContextState,
  /** the store loudspeaker in reach and what it should be playing, or null (shown on the street too) */
  speaker: null as Song | null,
  field: { ear: [0, 0], yaw: 0, source: null, level: 0, bounces: [] } as Field,
}
