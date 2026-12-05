/**
 * One frame of the walker's feet, heard: works out what is underfoot, asks the
 * gait whether that makes a sound, and passes the answer to the soundscape and
 * the debug readout.
 */
import type { Relief } from '../physics/collision.ts'

/** What footfall asks of the ground: the relief, or something standing in for it (a boat's planks). */
type Ground = Pick<Relief, 'wet' | 'material'>
import type { Footing, Gait } from '../physics/gait.ts'
import { grounded, type Vertical } from '../physics/motion.ts'
import type { Point } from '../street/types.ts'
import { emit } from './cues.ts'
import { telemetry } from './telemetry.ts'

export interface Stride {
  at: Point
  /** horizontal metres per second actually travelled */
  speed: number
  /** vertical velocity before this frame's landing, negative when falling */
  fall: number
  running: boolean
}

export function footfall(
  gait: Gait,
  relief: Ground,
  body: Vertical,
  { at, speed, fall, running }: Stride,
  dt: number,
): void {
  // Wet counts even in mid-fall: the splash comes at the surface, not the bed.
  const footing: Footing = relief.wet(at, body.height)
    ? 'water'
    : grounded(body)
      ? relief.material(at, body.floor)
      : null
  const cue = gait.step({ footing, speed, fall, running }, dt)
  if (cue) {
    emit(cue)
    Object.assign(telemetry, { cue, count: telemetry.count + 1, at: performance.now() })
  }
  Object.assign(telemetry, { footing, speed, running })
}
