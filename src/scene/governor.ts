/**
 * A governor for the pixel ratio, as a flyball governor holds an engine's
 * speed: frames over budget shed pixels, frames steadily at budget try a few
 * more. No three.js, so it can be tested on recorded frame times.
 *
 * The frame interval cannot fall below the display's vsync (16.7 ms at 60 Hz),
 * so headroom is invisible: the only way to learn a finer ratio is affordable is
 * to try it. A ratio that proved too slow is not retried for a while, or the
 * governor would hunt up and down, and each change resizes every render target.
 */

export const BUDGET = 1000 / 60 // ms
const SLACK = 1.1 // over 18.3 ms (under 55 fps) sheds pixels
const STEP = 0.25 // the smallest change in ratio, up or down
const GRAIN = 0.125
const PATIENCE = 4 // seconds steady at budget before trying more pixels
const MEMORY = 60 // seconds a ratio that failed is left alone

export interface Throttle {
  dpr: number
  floor: number
  ceiling: number
  /** seconds in a row at budget */
  calm: number
  /** the lowest ratio that proved too slow, and seconds since */
  failed: number
  since: number
}

/**
 * The ink lines want 2× or more to stay smooth, so that is where the governor
 * starts and the most it asks for; it gives way down to the screen's own 1×.
 */
export function throttle(devicePixelRatio: number): Throttle {
  const ceiling = Math.min(3, Math.max(2, devicePixelRatio))
  return { dpr: ceiling, floor: 1, ceiling, calm: 0, failed: Infinity, since: 0 }
}

const quantize = (dpr: number) => Math.floor(dpr / GRAIN) * GRAIN

/** One second's verdict from its mean frame time; returns the ratio to render at. */
export function regulate(t: Throttle, mean: number): number {
  t.since += 1
  if (mean > BUDGET * SLACK) {
    t.calm = 0
    // Fill cost goes with pixel count, the square of the ratio: aim straight
    // for the budget rather than creeping down a step a second.
    const aim = quantize(Math.min(t.dpr - STEP, t.dpr * Math.sqrt(BUDGET / mean)))
    const next = Math.max(t.floor, aim)
    if (next < t.dpr) {
      t.failed = Math.min(t.dpr, t.since < MEMORY ? t.failed : Infinity)
      t.since = 0
      t.dpr = next
    }
    return t.dpr
  }
  t.calm += 1
  if (t.calm < PATIENCE) return t.dpr
  t.calm = 0
  if (t.since >= MEMORY) t.failed = Infinity
  const up = Math.min(t.ceiling, t.dpr + STEP)
  if (up < t.failed) t.dpr = up
  return t.dpr
}
