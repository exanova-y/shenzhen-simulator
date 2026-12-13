// The cranes' rounds. Each flies in low down the mall from a roost over one end of the cell,
// carrying hardware for a server hall, skims over a waypoint (Jensen's boat), climbs to lay it on
// its roof, and flies back the same way to a roost, weaving side to side and rising and
// falling on sine waves both ways. Positions are a function of time alone, so every copy of the
// street and every reload agree, and nothing needs stepping. No three.js.
import type { Cell } from './torus.ts'

/** Street metres: east, north, up. */
export type Vec3 = [number, number, number]

export const FERRY = {
  cranes: 16, // a departure every period / cranes = 11.25 s, so the halls go up as before
  /** s for a round trip, out and back */
  period: 180, // was 90: half the flying speed over the same paths
  /** m the path weaves to either side at its widest, mid leg: inside the mall's width */
  sway: 6,
  /** full side-to-side waves in one leg */
  waves: 2.5,
  /** m it rises and falls, twice per side-to-side wave */
  bob: 1.5,
  /** m the leg arches above the straight line between its ends, at its middle */
  arch: 4,
  /** share of the halls already standing when the page loads */
  standing: 0.3,
}
// Roosts: m above the street, m in from each end of the cell, m to either side of the mall.
// Low, below the roofs, so the cranes come in down the mall at the height of the street's trees.
const ROOST = { height: 14, inset: 12, across: [-6, 0, 6] }

const step = () => FERRY.period / FERRY.cranes
const standing = (halls: number) => Math.floor(halls * FERRY.standing)
const mod = (n: number, m: number) => ((n % m) + m) % m

/** Halls standing at time `t` (s since load), of `halls`. */
export function laid(t: number, halls: number): number {
  const arrived = t < FERRY.period / 2 ? 0 : Math.floor((t - FERRY.period / 2) / step()) + 1
  return Math.min(halls, standing(halls) + arrived)
}

/** When hall `k` was laid, s since load: −∞ for those standing at load. */
export function layTime(k: number, halls: number): number {
  const first = standing(halls)
  return k < first ? -Infinity : FERRY.period / 2 + (k - first) * step()
}

/**
 * Point `u` ∈ [0, 1] of a leg from `a` to `b`: on the straight line at both ends, weaving between.
 * A `calm` leg keeps to the straight line: the approach over a roof, where a sway would clip it.
 */
export function weave(a: Vec3, b: Vec3, u: number, phase = 0, calm = false): Vec3 {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const flat = Math.hypot(d[0], d[1]) || 1
  // Sways and lifts fade in and out with sin(πu), so a leg starts and ends exactly at its ends.
  const envelope = calm ? 0 : Math.sin(Math.PI * u)
  const wave = 2 * Math.PI * FERRY.waves * u + phase
  const side = FERRY.sway * Math.sin(wave) * envelope
  const lift = (FERRY.arch + FERRY.bob * Math.sin(2 * wave)) * envelope
  return [
    a[0] + d[0] * u - (d[1] / flat) * side,
    a[1] + d[1] * u + (d[0] / flat) * side,
    a[2] + d[2] * u + lift,
  ]
}

/** Point `u` of the legs through `points` in turn, split by length so the pace is even; `calm[k]` as weave's. */
export function route(points: Vec3[], u: number, phase = 0, calm: boolean[] = []): Vec3 {
  const lengths = points
    .slice(1)
    .map((p, k) => Math.hypot(...([0, 1, 2].map((i) => p[i] - points[k][i]) as Vec3)))
  const total = lengths.reduce((sum, l) => sum + l, 0) || 1
  let start = 0
  for (let k = 0; k < lengths.length; k++) {
    const share = lengths[k] / total
    if (u <= start + share || k === lengths.length - 1) {
      const v = share > 0 ? Math.min(1, Math.max(0, (u - start) / share)) : 1
      return weave(points[k], points[k + 1], v, phase + k, calm[k])
    }
    start += share
  }
  return points[points.length - 1]
}

/** How a crane comes onto a hall's roof: `height` m up it flies level, from `reach` m out, before it lowers the load. */
export interface Approach {
  reach: number
  height: number
}

/**
 * The way in to `top` from `from`, outbound order: climbing to `over.height` while still `over.reach`
 * out (so no wall is met), level to above the hall, then straight down onto it.
 */
function landing(from: Vec3, top: Vec3, over: Approach): Vec3[] {
  const [dx, dy] = [from[0] - top[0], from[1] - top[1]]
  const out = Math.hypot(dx, dy) || 1
  const height = Math.max(over.height, top[2])
  return [
    [top[0] + (dx / out) * over.reach, top[1] + (dy / out) * over.reach, height],
    [top[0], top[1], height],
  ]
}

export interface Flight {
  at: Vec3
  /** which way it is flying, not normalised */
  heading: Vec3
  /** outbound, with a hall slung under it */
  laden: boolean
  /** the hall it is carrying or has just laid */
  hall: number
}

/**
 * Where crane `crane` is at time `t`. `tops` are where each hall is set down, in the order they
 * are laid; `roosts` where the cranes come from and go back to; every leg passes over `pass`. Trip n of all the cranes in turn
 * carries hall n, so the halls go up one every period / cranes seconds; once all stand, the
 * cranes keep coming, bringing replacements.
 */
export function flight(
  crane: number,
  t: number,
  tops: Vec3[],
  roosts: Vec3[],
  pass: Vec3 | null = null,
  approaches: Approach[] = [],
  displace?: (at: Vec3, ahead: number) => Vec3,
): Flight {
  const { period, cranes } = FERRY
  const local = t - crane * step()
  const trip = Math.floor(local / period)
  const n = trip * cranes + crane
  const hall = mod(n + standing(tops.length), tops.length)
  const phase = local - trip * period
  const laden = phase < period / 2
  const u = (laden ? phase : phase - period / 2) / (period / 2)
  // Knuth's multiplicative hash spreads consecutive trips over the roosts.
  const roost = (k: number) => roosts[mod(Math.imul(k, 0x9e3779b1) >>> 7, roosts.length)]
  const top = tops[hall]
  const home = roost(laden ? 2 * n : 2 * n + 1)
  // Outbound order, roost to roof; the way back is the same reversed. Only the legs over the
  // roof (the last two out) are calm.
  const over = approaches[hall]
  const final = over ? landing(pass ?? home, top, over) : []
  const out = [home, ...(pass ? [pass] : []), ...final, top]
  const calm = out.slice(1).map((_, k) => k >= out.length - 1 - final.length)
  const [points, legs] = laden ? [out, calm] : [[...out].reverse(), [...calm].reverse()]
  // Sample the disturbed path twice so the bird banks with the wave.
  const sample = (v: number) => {
    const p = route(points, v, n, legs)
    return displace ? displace(p, ((v - u) * period) / 2) : p
  }
  const at = sample(u)
  const ahead = sample(Math.min(u + 0.002, 1))
  const heading: Vec3 = [ahead[0] - at[0], ahead[1] - at[1], ahead[2] - at[2]]
  return { at, heading, laden, hall }
}

/** High over each end of the cell, to either side of the mall: where the cranes come and go. */
export function roosts(cell: Cell): Vec3[] {
  const [c, s] = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const ends = [cell.start + ROOST.inset, cell.start + cell.period[1] - ROOST.inset]
  return ends.flatMap((along) =>
    ROOST.across.map((across): Vec3 => [
      cell.origin[0] + c * along - s * across,
      cell.origin[1] + s * along + c * across,
      ROOST.height,
    ]),
  )
}
