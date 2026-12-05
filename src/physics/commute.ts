/**
 * The executives' day: down a zipline under the same physics as the walker,
 * then on the roof whatever the Markov chain in street/routine.ts draws: in
 * through the stairhead door, off the edge on a wing, or a chat, with a
 * colleague on the same roof if there is one, else on the phone. No three.js.
 */
import { hang, type Anchor, type Span } from '../street/zipline.ts'
import { DWELL, next, type Activity } from '../street/executiveStateTransition.ts'
import { call, chat, type Talk } from '../street/watercooler.ts'
import { advance, launch, type Glide } from './aerofoil.ts'
import type { Vertical } from './motion.ts'
import { ride, type Ride } from './trolley.ts'

const PUSH = 2 // m/s, as the walker's step off
const STRIDE = 1.2 // m/s across a roof
const REGION = 30 // m; a colleague this near, on the same roof, is walked over to
const LEVEL = 3 // m of height within which two people are on the same roof
const APART = 1.4 // m between two talking
const STEP_IN = 1.5 // m past the low mast where a rider lets go
const AISLE = 1.1 // m between people landing at the same mast
const DOOR = 5 // m past the low mast to the stairhead door
// Hands above feet when hanging under a wing: a 1.75 m reach and the 0.3 m bar.
export const WING = 2.05
const LAUNCH = 12 // m/s off the roof's edge; the wing stalls near 9
const STRAIGHT = 4 // s flown straight out, clear of the building, before circling down
// rad the pilot looks to one side of the heading: a steady turn of about 35 m radius.
const CIRCLE = 0.25
const LOBBY = 3 // s from touchdown to walking in at street level

export interface Commuter {
  activity: Activity
  /** seconds since the activity began */
  clock: number
  /** the line being ridden, or the last one */
  ride: Ride
  /** the feet, or for a glider the hands on the bar: x east, y north, z up */
  at: Anchor
  /** rad from east, anticlockwise: the way the body faces */
  heading: number
  glide: Glide | null
  /** the colleague in a chat, by index, or null on the phone */
  partner: number | null
  talk: Talk | null
  /** 0 opened the talk, 1 was walked over to */
  role: 0 | 1
  /** out of sight: through a door, or into a lobby */
  inside: boolean
}

// The trolley hangs a body from the cable; nobody reads where a commuter's feet are.
const unused: Vertical = { height: 0, velocity: 0, flying: false, floor: 0 }

const along = ({ high, low }: Span): [number, number] => {
  const [dx, dy] = [low[0] - high[0], low[1] - high[1]]
  const d = Math.hypot(dx, dy)
  return [dx / d, dy / d]
}

/** A point on the landing roof, `ahead` metres past the low mast and `aside` to its left. */
function onRoof(span: Span, ahead: number, aside: number): Anchor {
  const [ux, uy] = along(span)
  return [
    span.low[0] + ux * ahead - uy * aside,
    span.low[1] + uy * ahead + ux * aside,
    span.decks[1],
  ]
}

/** Where the stairhead door is on a line's landing roof. */
export const door = (span: Span): Anchor => onRoof(span, DOOR, 0)

/** One per line, spread along them, so they are not all leaving at once. */
export function commuters(spans: Span[], count = spans.length): Commuter[] {
  if (!spans.length) return []
  return Array.from({ length: count }, (_, i) => {
    const r: Ride = { span: spans[i % spans.length], t: (i * 0.37) % 0.9, speed: 8 }
    return {
      ...{ activity: 'ride' as Activity, clock: 0, ride: r, at: hang(r.span, r.t), heading: 0 },
      ...{ glide: null, partner: null, talk: null, role: 0 as const, inside: false },
    }
  })
}

/** Walks toward `to`, stopping `short` of it; true once there. */
function walk(c: Commuter, to: Anchor, short: number, dt: number): boolean {
  const [dx, dy] = [to[0] - c.at[0], to[1] - c.at[1]]
  const d = Math.hypot(dx, dy)
  if (d > 1e-6) c.heading = Math.atan2(dy, dx)
  if (d <= short) return true
  const s = Math.min(STRIDE * dt, d - short) / d
  c.at = [c.at[0] + dx * s, c.at[1] + dy * s, c.at[2]]
  return false
}

function begin(c: Commuter, activity: Activity) {
  Object.assign(c, { activity, clock: 0, partner: null, talk: null, role: 0, inside: false })
}

function pair(staff: Commuter[], i: number, j: number, random: () => number) {
  const talk = chat(random)
  ;[i, j].forEach((k, role) => {
    begin(staff[k], 'chat')
    Object.assign(staff[k], { partner: i + j - k, talk, role })
  })
}

/** Another commuter standing idle on the same roof, near enough to walk to. */
function colleague(staff: Commuter[], i: number): number | null {
  const [x, y, z] = staff[i].at
  const j = staff.findIndex(
    (o, k) =>
      k !== i &&
      o.activity === 'roof' &&
      Math.abs(o.at[2] - z) < LEVEL &&
      Math.hypot(o.at[0] - x, o.at[1] - y) < REGION,
  )
  return j < 0 ? null : j
}

/** The minute is up: draw the next activity from the chain and start it. */
function decide(staff: Commuter[], i: number, spans: Span[], random: () => number) {
  const c = staff[i]
  const to = next(c.activity, random())
  const was = c.partner
  if (to === 'chat') {
    // Talking on together if the other is still here; or walking over to someone; or the phone.
    const j = was !== null && staff[was].partner === i ? was : colleague(staff, i)
    if (j !== null) return pair(staff, i, j, random)
    begin(c, 'chat')
    c.talk = call(random)
    return
  }
  begin(c, to)
  if (to === 'ride') {
    // From the top of the next line: the lift up is not shown.
    c.ride = { span: spans[(spans.indexOf(c.ride.span) + 1) % spans.length], t: 0, speed: PUSH }
  } else if (to === 'glide') {
    // Off the roof's edge, back the way the cable came.
    const [ux, uy] = along(c.ride.span)
    c.glide = launch(LAUNCH, 0, Math.atan2(-uy, -ux))
    c.heading = c.glide.heading
    c.at = [c.at[0], c.at[1], c.at[2] + WING]
  }
}

function fly(c: Commuter, dt: number) {
  const g = c.glide!
  const circling = c.clock > STRAIGHT
  advance(g, 0, g.heading + (circling ? CIRCLE : 0), circling, dt)
  const ground = g.speed * Math.cos(g.path) * dt
  const [x, y, z] = c.at
  c.at = [
    x + ground * Math.cos(g.heading),
    y + ground * Math.sin(g.heading),
    z + g.speed * Math.sin(g.path) * dt,
  ]
  c.heading = g.heading
}

/** Advances everyone by dt. `random` draws the chain's transitions and what is said. */
export function commute(staff: Commuter[], spans: Span[], dt: number, random: () => number): void {
  staff.forEach((c, i) => {
    c.clock += dt
    const { span } = c.ride
    if (c.activity === 'ride') {
      ride(c.ride, unused, false, dt)
      c.at = hang(span, c.ride.t)
      c.heading = Math.atan2(...(along(span).reverse() as [number, number]))
      if (c.ride.t < 1) return
      begin(c, 'roof')
      c.at = onRoof(span, STEP_IN, ((i % 3) - 1) * AISLE)
      return
    }
    if (c.activity === 'glide') {
      fly(c, dt)
      if (c.at[2] - WING > 0) return
      begin(c, 'office')
      c.glide = null
      c.at = [c.at[0], c.at[1], 0]
      // Into the lobby at street level, not through the roof's door.
      c.ride = { ...c.ride, t: -1 }
      return
    }
    if (c.activity === 'office' && !c.inside)
      c.inside = c.ride.t < 0 ? c.clock > LOBBY : walk(c, door(span), 0, dt)
    if (c.activity === 'chat' && c.partner !== null) {
      const other = staff[c.partner].at
      // The one who walked over closes the gap; both face each other. The minute,
      // and the talk, begin when they meet, not while one crosses the roof.
      if (c.role === 0 && !walk(c, other, APART, dt)) c.clock = staff[c.partner].clock = 0
      else c.heading = Math.atan2(other[1] - c.at[1], other[0] - c.at[0])
    }
    if (c.clock >= DWELL) decide(staff, i, spans, random)
  })
}
