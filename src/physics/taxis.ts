// Amphibious soft robots that latch onto someone nearby and trail them for a while. No three.js.
//
// Taxis: movement steered by a stimulus. Each octobot picks a person or another octobot within
// RADIUS at random, follows at a standoff for LATCH seconds, then picks again. Alone, it wanders.
import { seeded } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import { BODY } from './contact.ts'
import { BERTH, DASH, escape, MOPED, type Hazard } from './evasion.ts'
import { bumps, exclude } from './excludedVolume.ts'
import { crawl, turn } from './locomotion.ts'
import { image, type Cell } from './torus.ts'

/** Metres an octobot looks round for someone to follow. */
export const RADIUS = 18
/** Seconds it follows one quarry: 30 s to 2 min. */
export const LATCH: [number, number] = [30, 120]
// Metres kept between centres: the 1.8 m octobot (Octobots.tsx) trails a person with its arm
// tips just off their heels, and snuggles up to another octobot, arms overlapping.
const STANDOFF = { person: 2, bot: 1.5 }
// Top speeds, m/s: a brisk walker's pace on land so it can keep up; slower swimming.
const PACE = { land: 1.7, water: 1.1 }
// Further than this and the quarry is lost, so it looks for another.
const LOST = RADIUS * 1.5
const TURN = 2.5 // radians a second
const ACCELERATION = 2 // m/s²

export type Medium = 'land' | 'water'

export interface Quarry {
  kind: 'person' | 'bot'
  index: number
}

export interface Octobot {
  position: Point
  /** radians from east */
  heading: number
  speed: number
  medium: Medium
  quarry: Quarry | null
  /** seconds on the clock when it lets go of the quarry */
  until: number
  /** seconds on the clock when it last latched onto someone; null if it never has */
  latched: number | null
  /** seconds on the clock when the walker last ran into it; null if never */
  bumped: number | null
  /** seconds on the clock when the walker last touched it, while pressed against it */
  contact: number | null
  /** where it is wandering to while it follows no one */
  goal: Point
  /** metres travelled, for the arms' rhythm */
  stride: number
}

/** What the octobots move through, read afresh every step. */
export interface Surroundings {
  people: Point[]
  cell: Cell | null
  /** false at a wall, a planter or a trunk; water is passable */
  passable(p: Point): boolean
  wet(p: Point): boolean
  /** the walker, when on foot: bumped into but never followed */
  walker?: Point | null
  /** mopeds: got out of the way of, and never overlapped */
  hazards?: Hazard[]
}

/** The octobots, stepped together so each sees where the others are now. */
export class Taxis {
  readonly bots: Octobot[]
  /** metres, the radius of an octobot's body for bumping into things */
  readonly girth: number
  private readonly random: () => number

  constructor(starts: Point[], seed = 8, girth = 0.7) {
    this.girth = girth
    this.random = seeded(seed)
    this.bots = starts.map((position) => ({
      position,
      heading: this.random() * Math.PI * 2,
      speed: 0,
      medium: 'land',
      quarry: null,
      until: 0,
      latched: null,
      bumped: null,
      contact: null,
      goal: position,
      stride: 0,
    }))
  }

  /** Where a quarry is now. */
  private where({ kind, index }: Quarry, people: Point[]): Point | undefined {
    return kind === 'person' ? people[index] : this.bots[index]?.position
  }

  /** The offset from `from` to `to`, the short way round on a torus. */
  private toward(from: Point, to: Point, cell: Cell | null): Point {
    return image(cell, [to[0] - from[0], to[1] - from[1]])
  }

  /** A person or another octobot in reach, at random; null if there is no one. */
  private choose(self: number, world: Surroundings): Quarry | null {
    const near = (p: Point) =>
      Math.hypot(...this.toward(this.bots[self].position, p, world.cell)) < RADIUS
    const found: Quarry[] = [
      ...world.people.flatMap((p, index) => (near(p) ? [{ kind: 'person' as const, index }] : [])),
      ...this.bots.flatMap((b, index) =>
        index !== self && near(b.position) ? [{ kind: 'bot' as const, index }] : [],
      ),
    ]
    return found.length ? found[Math.floor(this.random() * found.length)] : null
  }

  step(time: number, dt: number, world: Surroundings) {
    this.bots.forEach((bot, i) => {
      if (bot.quarry && time > bot.until) bot.quarry = null
      if (!bot.quarry) {
        bot.quarry = this.choose(i, world)
        if (bot.quarry) bot.latched = time
        bot.until = time + LATCH[0] + this.random() * (LATCH[1] - LATCH[0])
        this.befriend(i, bot.quarry, time, bot.until)
      }
      const target = bot.quarry ? this.where(bot.quarry, world.people) : undefined
      if (bot.quarry && !target) bot.quarry = null
      let offset = target ? this.toward(bot.position, target, world.cell) : null
      if (offset && Math.hypot(...offset) > LOST) [bot.quarry, offset] = [null, null]
      if (!offset) {
        offset = this.toward(bot.position, bot.goal, world.cell)
        if (Math.hypot(...offset) < 0.5) bot.goal = this.wander(bot.position)
      }
      const distance = Math.hypot(...offset)
      const standoff = bot.quarry ? STANDOFF[bot.quarry.kind] : 0.3
      const pace = PACE[bot.medium]
      // Eases off as it closes on the standoff, so it settles rather than overshoots; unless a
      // moped is coming, when it dashes straight off the moped's path whatever it was doing.
      const flee = escape(bot.position, world.hazards ?? [], world.cell, BERTH)
      const wanted = flee ? pace * DASH : Math.max(0, Math.min(pace, (distance - standoff) * 1.2))
      const aim = flee ? Math.atan2(flee[1], flee[0]) : Math.atan2(offset[1], offset[0])
      if (flee || distance > 1e-3) bot.heading = turn(bot.heading, aim, TURN * (flee ? 3 : 1) * dt)
      const change = Math.max(-ACCELERATION * dt, Math.min(ACCELERATION * dt, wanted - bot.speed))
      bot.speed += change
      // Boxed in: it stops, and if it was only wandering, wanders somewhere else.
      if (!crawl(bot, dt, world, flee ? 2.4 : distance, TURN * 2)) {
        bot.speed = 0
        if (!bot.quarry) bot.goal = this.wander(bot.position)
      }
    })
    // The walker running into one is noticed before they are pushed apart.
    const { walker, hazards = [] } = world
    if (walker) bumps(this.bots, walker, this.girth + BODY, time, world.cell)
    // Then no octobot overlaps another, a person, the walker or a moped: octobots shoulder each
    // other apart, and step aside for the rest, which do not give way.
    const people = walker ? [...world.people, walker] : world.people
    exclude(this.bots, {
      radius: this.girth,
      fixed: [
        ...people.map((at) => ({ at, radius: BODY })),
        ...hazards.map(({ position }) => ({ at: position, radius: MOPED })),
      ],
      cell: world.cell,
      passable: world.passable,
    })
    for (const bot of this.bots) bot.medium = world.wet(bot.position) ? 'water' : 'land'
  }

  /** Octobots are friendly: one followed by another follows it back, unless it has a friend. */
  private befriend(self: number, quarry: Quarry | null, time: number, until: number) {
    const friend = quarry?.kind === 'bot' ? this.bots[quarry.index] : undefined
    if (!friend || friend.quarry?.kind === 'bot') return
    Object.assign(friend, { quarry: { kind: 'bot', index: self }, latched: time, until })
  }

  /** Pairs of octobots with each other within `reach` metres: each in at most one pair. */
  companions(reach: number, cell: Cell | null): [number, number][] {
    const taken = new Set<number>()
    const pairs: [number, number][] = []
    this.bots.forEach((bot, i) => {
      const j = bot.quarry?.kind === 'bot' ? bot.quarry.index : -1
      if (j < 0 || taken.has(i) || taken.has(j)) return
      if (Math.hypot(...this.toward(bot.position, this.bots[j].position, cell)) > reach) return
      pairs.push(i < j ? [i, j] : [j, i])
      taken.add(i).add(j)
    })
    return pairs
  }

  private wander([x, y]: Point): Point {
    const angle = this.random() * Math.PI * 2
    const reach = 3 + this.random() * 9
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
  }
}
