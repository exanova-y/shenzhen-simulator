/**
 * Riding a zipline: a point mass hung from a trolley that rolls down the cable
 * under gravity, against rolling resistance and air drag. No three.js.
 */
import { grade, hang, run, type Span } from '../street/ropeway.ts'
import type { Point } from '../street/types.ts'
import type { Vertical } from './motion.ts'

const G = 9.81 // m/s²
// Cable down to the feet: arms raised, so the eyes (1.7 m) ride half a metre under the wire.
export const HANG = 2.2
const REACH = 1.6 // m from raised hands to a cable that can be caught
const PUSH = 2 // m/s; the step off the roof
const ROLLING = 0.015 // sheave rolling resistance, as a fraction of weight
// ½ρ·C_D·A / m with ρ 1.2 kg/m³, C_D·A 0.6 m² (a hanging adult) and aerofoil.ts's 70 kg walker.
const DRAG = 0.005 // per metre
// Friction added by the hand brake, as a fraction of weight: enough to hold on the steepest cable (68 %).
const BRAKE = 0.8
// A spring arrester before the low mast: the cap v² = DOCK² + 2·ARREST·d on speed d metres out.
const ARREST = 6 // m/s²
const DOCK = 2 // m/s on arrival
const LAST = 0.97 // no catching the cable beyond this: the arrester is there
const SUBSTEP = 1 / 240 // s

export interface Ride {
  span: Span
  /** fraction of the way across, from the high mast */
  t: number
  /** m/s along the cable, downhill */
  speed: number
}

/** What the readout shows: the ride, if any, or whether a cable is in reach. */
export const gauge = { ride: null as Ride | null, reach: false }

/** Catch the cable within reach of raised hands, if there is one. */
export function clip(spans: Span[], at: Point, feet: number): Ride | null {
  for (const span of spans) {
    const [dx, dy] = [span.low[0] - span.high[0], span.low[1] - span.high[1]]
    const along = ((at[0] - span.high[0]) * dx + (at[1] - span.high[1]) * dy) / (dx * dx + dy * dy)
    const t = Math.max(0, Math.min(1, along))
    if (t > LAST) continue
    const [x, y, z] = hang(span, t)
    if (Math.hypot(x - at[0], y - at[1], z - feet - HANG) <= REACH) return { span, t, speed: PUSH }
  }
  return null
}

/** Metres of cable still ahead. */
export function remaining({ span, t }: Ride): number {
  // The slope varies by a few per cent along a span, so its mean stretch is close enough.
  const stretch = Math.hypot(1, (span.low[2] - span.high[2]) / run(span))
  return (1 - t) * run(span) * stretch
}

/**
 * Advance the ride by dt and hang the body from the trolley; returns where it
 * is over the street. Along the cable, with θ its slope below the horizontal:
 * dv/dt = g·sin θ − μ·g·cos θ − k·v². The brake adds to μ and can hold the
 * rider still. The ride is over when `t` reaches 1; dropping the Ride lets go,
 * and the body keeps the vertical speed it had.
 */
export function ride(r: Ride, body: Vertical, brake: boolean, dt: number): Point {
  const across = run(r.span)
  const steps = Math.max(1, Math.ceil(dt / SUBSTEP))
  const h = dt / steps
  let sine = 0
  for (let i = 0; i < steps && r.t < 1; i++) {
    const slope = grade(r.span, r.t)
    // Metres of cable per metre across: 1 / cos θ.
    const stretch = Math.hypot(1, slope)
    sine = -slope / stretch
    r.speed += (G * sine - DRAG * r.speed * r.speed) * h
    // Friction opposes motion and never reverses it.
    r.speed = Math.max(0, r.speed - ((ROLLING + (brake ? BRAKE : 0)) * G * h) / stretch)
    r.speed = Math.min(r.speed, Math.sqrt(DOCK * DOCK + 2 * ARREST * remaining(r)))
    r.t = Math.min(1, r.t + (r.speed * h) / (stretch * across))
  }
  const [x, y, z] = hang(r.span, r.t)
  body.height = z - HANG
  body.velocity = -r.speed * sine
  body.flying = false
  return [x, y]
}

/** Per frame, for the readout: the ride, or whether E would start one here. */
export function report(r: Ride | null, spans: Span[], at: Point, feet: number): void {
  gauge.ride = r
  gauge.reach = !r && clip(spans, at, feet) !== null
}
