/**
 * What the sound model believes right now, for the on-screen debug readout.
 * Plain mutable state: written every frame, read a few times a second.
 */
import type { Cue, Footing } from '../physics/gait.ts'
import type { Cue as Song } from '../street/audioFilters.ts'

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
}
