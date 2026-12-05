/**
 * One frame of a glide in the world: the aerofoil moves the walker, buildings
 * and bodies stop them, and the ground ends the flight. No three.js.
 */
import type { Point } from '../street/types.ts'
import { advance, launch, stallSpeed, type Glide } from './aerofoil.ts'
import type { Relief } from './collision.ts'
import { keepClear } from './contact.ts'
import { toggleFlight, type Vertical } from './motion.ts'
import type { Air } from './wind.ts'

const CEILING = 300 // m; as for powered flight

/** What the readout shows: the glide, if any, and how long frames take. */
export const instruments = {
  glide: null as Glide | null,
  wind: null as Air | null,
  /** smoothed wall time between frames, and spent in the walker's physics, ms */
  frame: 16.7,
  physics: 0,
  /** where the walker's eyes are: metres east and north of the site centre, and up */
  fix: null as { east: number; north: number; up: number } | null,
}

export interface View {
  pitch: number
  yaw: number
  /** the airbrake: S held */
  brake: boolean
}

// The wing flies through the air and the air drifts over the street, so the track
// is airspeed plus wind. Treating the wind as steady within a frame is fair
// because it changes over half a minute (wind.ts), not within a glide's turn.

/**
 * The horizontal half: fly the wing for dt and move along its track, carried
 * by the wind, sliding on whatever is in the way. Returns where the walker ends up (unwrapped).
 */
export function soar(
  g: Glide,
  body: Vertical,
  from: Point,
  relief: Relief,
  agents: Point[],
  { pitch, yaw, brake }: View,
  air: Air,
  dt: number,
): Point {
  advance(g, pitch, yaw, brake, dt)
  const ahead = g.speed * Math.cos(g.path) * dt
  const east = -Math.sin(g.heading) * ahead + air.east * dt
  const north = Math.cos(g.heading) * ahead + air.north * dt
  const run = Math.hypot(east, north)
  const to = keepClear(from, relief.slide(from, east, north, body.height), agents, body.height)
  // Striking a wall keeps only the speed that slid along it; head-on, the wing stops and drops.
  if (run > 1e-6) {
    const moved = Math.hypot(to[0] - from[0], to[1] - from[1])
    if (moved < run * 0.99) g.speed *= moved / run
  }
  return to
}

/**
 * The vertical half, after the floor under the new spot is known. True when
 * the walker has touched down and the glide is over.
 */
export function settle(g: Glide, body: Vertical, air: Air, dt: number): boolean {
  body.velocity = g.speed * Math.sin(g.path) + air.up
  body.height = Math.min(CEILING, body.height + body.velocity * dt)
  if (body.height > body.floor) return false
  body.height = body.floor
  body.velocity = 0
  body.flying = false
  return true
}

/** Fold the wing in mid-air: what was the climb or sink becomes a free fall. */
export function fold(g: Glide, body: Vertical): void {
  body.flying = false
  body.velocity = g.speed * Math.sin(g.path)
}

/**
 * A double tap of Space on the torus; returns the glide after it. Gliding, it
 * folds the wing and the walker falls. Already in the air before the taps
 * (hovering, falling off a roof or a bough, falling after a fold), the drop a
 * double tap would start becomes a glide: the wing takes the speed it has and,
 * if too slow, dives until the air holds it. From the ground, only a run at
 * flying speed takes off; slower, it is the slab's powered flight, to gain height first.
 */
export function wingTap(
  glide: Glide | null,
  body: Vertical,
  fromGround: boolean,
  ground: number,
  heading: number,
): Glide | null {
  if (glide) {
    fold(glide, body)
    return null
  }
  if (fromGround && ground < stallSpeed()) {
    toggleFlight(body)
    return null
  }
  body.flying = true
  // From the ground the first tap already jumped, so its climb is in body.velocity.
  return launch(ground, body.velocity, heading)
}

/** Exponential smoothing, so the readout holds still enough to read. */
export function meter(frameMs: number, physicsMs: number): void {
  instruments.frame += 0.05 * (frameMs - instruments.frame)
  instruments.physics += 0.05 * (physicsMs - instruments.physics)
}
