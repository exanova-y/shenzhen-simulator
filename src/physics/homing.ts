// Flying to a place marked with the crosshair on the O'Neill cylinder. No rendering.
import type { Point } from '../street/types.ts'
import { bend, type Triple } from './bend.ts'
import type { Vertical } from './motion.ts'
import { image, type Cell } from './torus.ts'

/** The place marked (double click, scene/Beacon.tsx), on the flat street, or null. */
export const beacon: Beacon = {
  target: null,
  height: 0,
  normal: [0, 0, 1],
  from: [0, 0],
  offset: [0, 0],
}

/**
 * A mark. `target` is where it is in the cell, wrapped, `height` how high, and `normal` the
 * way the surface there faces (east, north, up): for the ring, which lies on that surface.
 * The flight instead follows `offset`, the way the crosshair looked from `from`, unwrapped:
 * the cylinder is not symmetric about the viewer, so the nearest copy of the place (image())
 * can lie the other way round from the one aimed at.
 */
export interface Beacon {
  target: Point | null
  height: number
  normal: Triple
  from: Point
  offset: Point
}

const SPEED = 45 // m/s over the ground: across the cylinder (600 m) in about 15 s
const APEX = 0.25 // of the distance: how far the arc rises above the straight line midway
// Metres. Short of the axis 200 m up, where the bend (bend.ts CORE) folds things inside out.
const CEILING = 150

/**
 * A flight under way: a smoothed arc from where it began to the very point aimed at. Off a wall
 * that is in the air; the flight ends there, and the walker's own gravity takes them down.
 */
export interface Homing {
  from: Point
  offset: Point
  /** heights at the start and on landing, and the arc's rise above the line between them */
  rise: [start: number, end: number, apex: number]
  duration: number
  /** 0 at take-off, 1 on landing */
  t: number
  /** the mall's direction, radians from east: the frame bend() works in */
  angle: number
}

/** The head's angles, boxed as the walker keeps them: yaw about up, then pitch (three.js 'YXZ'). */
type Angle = { current: number }

const TURN = 2.5 // per second: how quickly the gaze swings onto where it should be
const LEVEL = 0.7 // of the flight, after which the gaze eases from the mark to the horizon

/** Takes off for the beacon from `at`, or null with none set or already there. */
export function launch(at: Point, v: Vertical, cell: Cell): Homing | null {
  if (!beacon.target) return null
  // Less whatever was walked since marking: that stretch is short, so its nearest image is right.
  const walked = image(cell, [at[0] - beacon.from[0], at[1] - beacon.from[1]])
  const offset: Point = [beacon.offset[0] - walked[0], beacon.offset[1] - walked[1]]
  const distance = Math.hypot(offset[0], offset[1])
  if (distance < 1) return null
  // To the point aimed at, not the roof above it: on a wall it stops in the air and falls.
  const end = beacon.height
  const apex = Math.min(CEILING - Math.max(v.height, end), APEX * distance)
  v.flying = false
  v.velocity = 0
  const duration = distance / SPEED + 1
  return { from: at, offset, rise: [v.height, end, apex], duration, t: 0, angle: cell.angle }
}

/**
 * One frame of a flight: where the walker is now on the street plane; their height is set on
 * `v`. It flies through whatever stands in the way. On landing the beacon is cleared and
 * `h.t` is 1.
 */
export function home(h: Homing, v: Vertical, dt: number, yaw?: Angle, pitch?: Angle): Point {
  h.t = Math.min(1, h.t + dt / h.duration)
  // Eased both ends, so it lifts off and touches down gently rather than at full speed.
  const s = h.t * h.t * (3 - 2 * h.t)
  const [start, end, apex] = h.rise
  v.height = start + (end - start) * s + 4 * apex * s * (1 - s)
  v.velocity = 0
  if (yaw && pitch) steer(h, s, v.height, dt, yaw, pitch)
  if (h.t >= 1) beacon.target = null
  return [h.from[0] + h.offset[0] * s, h.from[1] + h.offset[1] * s]
}

/**
 * Turns the head through a flight: on the mark, as it is drawn from where the walker now is, so
 * it stays in view while the cylinder rolls round under them; then, near the end, level with
 * the horizon along the way flown, so the walker lands looking about them, not at the sky.
 * Eased, so a drag of the mouse still looks around and the gaze drifts back.
 */
function steer(h: Homing, s: number, eye: number, dt: number, yaw: Angle, pitch: Angle) {
  const [c, n] = [Math.cos(h.angle), Math.sin(h.angle)]
  // What is left to fly, in the mall's frame, as bend() draws it from here.
  const [x, y] = [h.offset[0] * (1 - s), h.offset[1] * (1 - s)]
  const [a, b, u] = bend([c * x + n * y, -n * x + c * y, h.rise[1]])
  // Back to the street plane, then world: east is x, north is −z, up is y.
  const east = c * a - n * b
  const north = n * a + c * b
  const flat = Math.hypot(east, north)
  // Looking almost straight up or down the heading is unsteady, so keep the one flown.
  const heading =
    flat > 0.2 * Math.hypot(flat, u - eye)
      ? Math.atan2(-east, north)
      : Math.atan2(-h.offset[0], h.offset[1])
  const level = Math.min(1, Math.max(0, (s - LEVEL) / (1 - LEVEL)))
  const goal = Math.atan2(u - eye, flat) * (1 - level * level * (3 - 2 * level))
  const k = 1 - Math.exp(-TURN * dt)
  // The short way round for yaw, which is an angle with no ends.
  yaw.current += Math.atan2(Math.sin(heading - yaw.current), Math.cos(heading - yaw.current)) * k
  pitch.current += (goal - pitch.current) * k
}
