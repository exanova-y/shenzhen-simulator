// How high a walkway runs at each place along the mall (ink-v2): level stretches of
// differing height joined by flights of steps. The pattern is a function of where along
// the torus's cell a point lies, repeating with the cell's length, so a lane folded
// across a seam lands on decks of the same heights as the lane already there. No three.js.
import { seeded } from './polygon.ts'

/** A level stretch or one step of a flight: metres along the cell, and its walking surface. */
export interface Level {
  from: number
  to: number
  top: number
}

// Walking surfaces, metres above the street (water at −0.25). Varied so the lanes rise
// and fall past one another; kept under a storey so the shopfronts still face them.
const LEVELS = [0.15, 0.45, 0.8, 1.1, 1.4]
const STRETCH = [20, 40] // metres of level walkway between flights
export const RISE = 0.2 // metres per step: under the walker's 0.35 m stride (collision.ts)
export const TREAD = 0.32 // metres

/** One period of a lane's pattern: where each stretch begins (in [0, period)) and its height. */
function schedule(lane: number, period: number): { start: number; top: number }[] {
  const random = seeded(1000 + lane)
  const stretches: { start: number; top: number }[] = []
  const pick = (not: number[]) => {
    const choices = LEVELS.filter((h) => !not.includes(h))
    return choices[Math.floor(random() * choices.length)]
  }
  let at = random() * STRETCH[1]
  const first = at
  while (at < first + period - STRETCH[0]) {
    stretches.push({ start: at % period, top: pick([stretches.at(-1)?.top ?? -1]) })
    at += STRETCH[0] + random() * (STRETCH[1] - STRETCH[0])
  }
  // The last stretch runs on round to the first, so it must differ from it too.
  const last = stretches.at(-1)!
  if (stretches.length > 1 && last.top === stretches[0].top)
    last.top = pick([stretches[0].top, stretches.at(-2)!.top])
  return stretches.sort((a, b) => a.start - b.start)
}

/**
 * The levels of lane number `lane` between `from` and `to` metres along the cell,
 * in order: stretches, and the steps of the flight centred on each change of height.
 */
export function levels(lane: number, period: number, from: number, to: number): Level[] {
  const plan = schedule(lane, period)
  const found: Level[] = []
  const first = Math.floor(from / period) - 1
  for (let cycle = first; cycle * period < to + period; cycle++) {
    plan.forEach(({ start, top }, j) => {
      const next = plan[(j + 1) % plan.length]
      const end = next.start + (j + 1 === plan.length ? period : 0)
      const steps = Math.ceil(Math.abs(next.top - top) / RISE)
      const flight = steps * TREAD
      const base = cycle * period
      // The stretch, trimmed at both ends by half of the flights that meet it.
      const before = plan[(j - 1 + plan.length) % plan.length].top
      const entry = (Math.ceil(Math.abs(top - before) / RISE) * TREAD) / 2
      found.push({ from: base + start + entry, to: base + end - flight / 2, top })
      for (let k = 0; k < steps; k++) {
        const foot = base + end - flight / 2 + k * TREAD
        const height = top + ((k + 1) * (next.top - top)) / steps
        found.push({ from: foot, to: foot + TREAD, top: height })
      }
    })
  }
  return found
    .map((l) => ({ ...l, from: Math.max(l.from, from), to: Math.min(l.to, to) }))
    .filter((l) => l.to - l.from > 1e-6)
}
