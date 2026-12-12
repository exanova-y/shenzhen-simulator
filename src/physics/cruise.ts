// Boats under way on a network of waterways: a main channel, and side channels off it that a
// boat may turn into, run to the end of, come about in and leave again. No rendering.
import type { Point } from '../street/types.ts'

/** A waterway's centreline. A periodic one's ends meet across the torus seam: it runs on for ever. */
export interface Channel {
  line: Point[]
  periodic?: boolean
}

/** Where a side channel opens off another: metres along `from`, and the channel that opens there. */
export interface Junction {
  from: number
  at: number
  to: number
}

/** A boat's place on the network. Mutated by sail(). */
export interface Voyage {
  channel: number
  /** metres along the channel's line */
  s: number
  /** +1 with the line, −1 against it */
  dir: 1 | -1
  speed: number
  /** radians from east the bow points; eased onto the course, so a change of channel is a turn */
  heading: number
  /** where it entered a side channel, to rejoin by; null on the main channel */
  joined: Junction | null
  random: () => number
}

const TURN_RATE = 0.6 // rad/s at most: an 11 m sampan sculled round, not spun
const TAKE = 0.35 // chance a boat turns into a side channel it passes

/** Metres along a polyline at each of its points. */
function chainage(line: Point[]): number[] {
  const s = [0]
  for (let i = 1; i < line.length; i++)
    s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  return s
}

export const length = (channel: Channel) => chainage(channel.line).at(-1)!

/** The point `s` metres along a channel, and the direction there (radians from east). */
export function pointAt(channel: Channel, s: number): { at: Point; tangent: number } {
  const marks = chainage(channel.line)
  const total = marks.at(-1)!
  const t = channel.periodic ? ((s % total) + total) % total : Math.max(0, Math.min(total, s))
  let i = 1
  while (i < marks.length - 1 && marks[i] < t) i++
  const [a, b] = [channel.line[i - 1], channel.line[i]]
  const f = (t - marks[i - 1]) / (marks[i] - marks[i - 1] || 1)
  return {
    at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f],
    tangent: Math.atan2(b[1] - a[1], b[0] - a[0]),
  }
}

/** Metres along a line to its nearest point to `p`, and how far off it `p` is. */
function project(line: Point[], p: Point): { s: number; off: number } {
  const marks = chainage(line)
  let best = { s: 0, off: Infinity }
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const f = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)),
    )
    const off = Math.hypot(a[0] + dx * f - p[0], a[1] + dy * f - p[1])
    if (off < best.off) best = { s: marks[i - 1] + f * (marks[i] - marks[i - 1]), off }
  }
  return best
}

/**
 * The junctions of a network: wherever a non-periodic channel's first point lies within
 * `reach` metres of another channel, it opens off that one there. A side channel is drawn
 * from its mouth outward; its last point is a dead end.
 */
export function junctions(channels: Channel[], reach = 3): Junction[] {
  const found: Junction[] = []
  channels.forEach((side, to) => {
    if (side.periodic) return
    channels.forEach((main, from) => {
      if (from === to) return
      const { s, off } = project(main.line, side.line[0])
      if (off <= reach) found.push({ from, at: s, to })
    })
  })
  return found
}

/**
 * One step of `dt` seconds: along the channel; past a junction, perhaps into it; at a side
 * channel's dead end, about; back at its mouth, out onto the channel it opened off, either way.
 * A non-periodic main channel's ends turn a boat about too. Returns where the boat is.
 */
export function sail(v: Voyage, channels: Channel[], links: Junction[], dt: number): Point {
  const channel = channels[v.channel]
  const total = length(channel)
  const was = v.s
  v.s += v.dir * v.speed * dt
  if (!v.joined) {
    // Passed a mouth this step? Lengths wrap on a periodic channel, so compare unwrapped.
    const span = (x: number) => (channel.periodic ? ((x % total) + total) % total : x)
    const [lo, hi] = v.dir > 0 ? [span(was), span(v.s)] : [span(v.s), span(was)]
    const passed = links.find(
      (j) => j.from === v.channel && (lo <= hi ? j.at > lo && j.at <= hi : j.at > lo || j.at <= hi),
    )
    if (passed && v.random() < TAKE) {
      Object.assign(v, { channel: passed.to, s: 0, dir: 1, joined: passed })
    } else if (!channel.periodic && (v.s <= 0 || v.s >= total)) {
      v.s = Math.max(0, Math.min(total, v.s))
      v.dir = v.dir > 0 ? -1 : 1
    }
  } else if (v.s >= total) {
    v.s = total
    v.dir = -1
  } else if (v.s <= 0) {
    const { from, at } = v.joined
    Object.assign(v, { channel: from, s: at, dir: v.random() < 0.5 ? 1 : -1, joined: null })
  }
  const { at, tangent } = pointAt(channels[v.channel], v.s)
  const course = v.dir > 0 ? tangent : tangent + Math.PI
  const off = Math.atan2(Math.sin(course - v.heading), Math.cos(course - v.heading))
  v.heading += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, off))
  return at
}
