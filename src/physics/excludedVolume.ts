// Excluded volume: no two bodies in the same place. Round bodies on the street plane are pushed
// apart where they overlap. No three.js.
import type { Point } from '../street/types.ts'
import { fold, image, type Cell } from './torus.ts'

/** Bodies that give way: moved apart from each other and out of the way of what does not. */
export interface Yielding {
  position: Point
}

/** Something that does not give way (a person, the walker, a moped), and its radius in metres. */
export interface Obstacle {
  at: Point
  radius: number
}

export interface Exclusion {
  /** metres, each yielding body's radius */
  radius: number
  fixed: Obstacle[]
  cell: Cell | null
  /** a push that would end in a wall is not made */
  passable(p: Point): boolean
}

// Rounds of pushing per step: a push can make a new overlap, which the next round settles.
const ROUNDS = 3
// Seconds apart after which a touch counts as a new bump.
const PARTED = 0.5

/** Moves `body` by `by`, if that leaves it somewhere it can be. */
function shove(body: Yielding, by: Point, { cell, passable }: Exclusion) {
  const next: Point = [body.position[0] + by[0], body.position[1] + by[1]]
  if (passable(next)) body.position = fold(next, cell)
}

/** The unit direction from `from` to `to` the short way round, and how far; east if on top. */
function between(from: Point, to: Point, cell: Cell | null): [Point, number] {
  const [dx, dy] = image(cell, [to[0] - from[0], to[1] - from[1]])
  const apart = Math.hypot(dx, dy)
  return [apart > 1e-6 ? [dx / apart, dy / apart] : [1, 0], apart]
}

/**
 * Separates overlapping bodies: two yielding bodies each move half the overlap apart; one
 * against a fixed body moves the whole overlap away from it. Distances are the short way round
 * a torus. Bodies exactly on top of each other are split east and west.
 */
export function exclude(bodies: Yielding[], rule: Exclusion) {
  const { radius, fixed, cell } = rule
  for (let round = 0; round < ROUNDS; round++) {
    bodies.forEach((a, i) => {
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j]
        const [[nx, ny], apart] = between(a.position, b.position, cell)
        const overlap = 2 * radius - apart
        if (overlap <= 0) continue
        shove(a, [(-nx * overlap) / 2, (-ny * overlap) / 2], rule)
        shove(b, [(nx * overlap) / 2, (ny * overlap) / 2], rule)
      }
      for (const { at, radius: theirs } of fixed) {
        const [[nx, ny], apart] = between(at, a.position, cell)
        const overlap = radius + theirs - apart
        if (overlap > 0) shove(a, [nx * overlap, ny * overlap], rule)
      }
    })
  }
}

/** A body that remembers being run into. */
export interface Bumpable extends Yielding {
  /** seconds on the clock of the last bump; null if never */
  bumped: number | null
  /** seconds on the clock of the last touch, while pressed together */
  contact: number | null
}

/**
 * Notes which bodies `toucher` is touching at `time`. A bump is the first touch after PARTED
 * seconds apart, so staying pressed against one is still the one bump.
 */
export function bumps(
  bodies: Bumpable[],
  toucher: Point,
  reach: number,
  time: number,
  cell: Cell | null,
) {
  for (const body of bodies) {
    if (between(body.position, toucher, cell)[1] >= reach) continue
    if (body.contact === null || time - body.contact > PARTED) body.bumped = time
    body.contact = time
  }
}
