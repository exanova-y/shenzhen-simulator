// How an octobot moves along its heading: feeling ahead for walls and turning off before it
// reaches them, rather than scraping along one. No three.js.
import type { Point } from '../street/types.ts'
import { fold, type Cell } from './torus.ts'

// Metres ahead the feelers reach: one body length, and two.
const FEELERS = [1.2, 2.4]
// Turns tried either side of the heading, radians: the gentlest clear one is taken.
const DETOURS = [0.35, 0.7, 1.05, 1.4, 1.8, 2.2, 2.6]

/** What moves: an octobot's place, heading, speed and how far it has gone. */
export interface Mover {
  position: Point
  /** radians from east */
  heading: number
  /** m/s */
  speed: number
  /** metres travelled, for the arms' rhythm */
  stride: number
}

export interface Ground {
  cell: Cell | null
  /** false at a wall, a planter, a trunk or a hull */
  passable(p: Point): boolean
}

/** `from` turned towards `to`, by at most `most` radians. */
export function turn(from: number, to: number, most: number): number {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + Math.max(-most, Math.min(most, delta))
}

/**
 * One step of `dt` seconds along the heading. The way ahead is felt as far as `horizon` metres
 * (no further than what it is heading for, so a wall behind a person does not turn it away);
 * if that is blocked it turns off by the gentlest clear detour. Failing any clear way ahead, a
 * heading whose next step alone is clear will do. False if it is boxed in and did not move.
 */
export function crawl(bot: Mover, dt: number, ground: Ground, horizon: number, rate: number) {
  const reach = bot.speed * dt
  if (reach <= 0) return true
  const at = (heading: number, d: number): Point => [
    bot.position[0] + Math.cos(heading) * d,
    bot.position[1] + Math.sin(heading) * d,
  ]
  const feelers = FEELERS.filter((d) => d <= horizon)
  for (const feel of [feelers, []])
    for (const turnBy of [0, ...DETOURS.flatMap((d) => [d, -d])]) {
      const heading = bot.heading + turnBy
      if (!ground.passable(at(heading, reach))) continue
      if (!feel.every((d) => ground.passable(at(heading, d)))) continue
      bot.position = fold(at(heading, reach), ground.cell)
      bot.heading = turn(bot.heading, heading, rate * dt)
      bot.stride += reach
      return true
    }
  return false
}
