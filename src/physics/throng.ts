/**
 * People avoiding people. Each pedestrian follows their route but may stand off
 * it sideways. When two are on course to bump, one of them, picked at random,
 * sidesteps to a random side; the other sees them move and keeps their line.
 * The viewer counts as a person who never gives way, and so does anyone reading
 * their phone: they bump into people, swerve off their line and look round for
 * a moment before going back to the screen. Bodies that still touch are pushed
 * apart. No three.js.
 */
import type { Walker } from '../street/crowd.ts'
import type { Point } from '../street/types.ts'
import { footed, type Footing, type Ground } from './footing.ts'
import { BODY, CONTACT, NOTICE, dot, onCourse, touching, type Viewer } from './contact.ts'
import { milestones, pace, type Pose } from './pacing.ts'
import { separate } from './jostle.ts'
import { fold, image, type Cell } from './torus.ts'

export { BODY }
const SIDESTEP = 0.9 // metres off the route; clears one body with the margin to spare
const SHIFT = 0.8 // m/s sideways
const HEED = 2 // seconds someone looks at the viewer after being bumped
const LOOK = 2 // seconds a phone reader looks round after walking into someone
const SWERVE = 1.3 // metres off the route a startled reader veers
// Separation jostles bodies by centimetres, so contact ends only a clear step apart.
const RELEASE = 0.3 // metres
/** Index standing for the viewer in a pairing. */
export const VIEWER = -1

interface Agent {
  walker: Walker
  marks: number[]
  pose: Pose
  /** metres along the route normal */
  offset: number
  target: number
  /** whom they are giving way to, or null */
  yielding: number | null
  position: Point
  velocity: Point
  /** in contact with the viewer at the last step */
  touched: boolean
  /** clock time until which they look at the viewer, after a bump */
  heedUntil: number
  /** reading their phone: they give way to nobody */
  reader: boolean
  /** clock time until which a reader, having bumped into someone, looks round */
  startledUntil: number
  /** touching anyone, viewer or walker, at the last step */
  contact: boolean
}

export class Throng {
  readonly agents: Agent[]
  /** clock time of the step under way */
  private now = 0

  /** what the crowd stands on: walls to keep off, and the height to stand at */
  readonly footing: Footing

  constructor(walkers: Walker[], ground: Ground) {
    this.footing = footed(ground)
    this.agents = walkers.map((walker) => {
      const marks = milestones(walker.route)
      const pose = pace(walker, marks, 0)
      return {
        walker,
        marks,
        pose,
        offset: 0,
        target: 0,
        yielding: null,
        position: pose.point,
        velocity: [0, 0],
        touched: false,
        heedUntil: -Infinity,
        reader: walker.look.phone === 'reading',
        startledUntil: -Infinity,
        contact: false,
      }
    })
  }

  private at(a: Agent, offset: number): Point {
    return [
      a.pose.point[0] + a.pose.normal[0] * offset,
      a.pose.point[1] + a.pose.normal[1] * offset,
    ]
  }

  /** Eyes on the screen: a reader who is not, just now, looking round. */
  private absorbed(a: Agent): boolean {
    return a.reader && this.now >= a.startledUntil
  }

  /** Starts `a` sidestepping for `other` to a random free side; false if absorbed or both sides are blocked. */
  private giveWay(a: Agent, other: number): boolean {
    if (this.absorbed(a)) return false
    const first = Math.random() < 0.5 ? 1 : -1
    for (const side of [first, -first]) {
      if (this.footing.blocked(this.at(a, side * SIDESTEP), 0)) continue
      a.yielding = other
      a.target = side * SIDESTEP
      return true
    }
    return false
  }

  /** Advances everyone to time t, dt seconds after the last step; on a torus, within its cell. */
  step(t: number, dt: number, viewer: Viewer | null, cell: Cell | null = null): void {
    const { agents } = this
    this.now = t
    for (const a of agents) a.pose = pace(a.walker, a.marks, t)
    const where = (i: number): [Point, Point] | null =>
      i === VIEWER
        ? viewer && [viewer.position, viewer.velocity]
        : [agents[i].position, agents[i].velocity]

    // Done giving way once the other has passed, or gone.
    for (const a of agents) {
      if (a.yielding === null) continue
      const other = where(a.yielding)
      const rel: Point | null = other && [other[0][0] - a.position[0], other[0][1] - a.position[1]]
      const relV: Point | null = other && [other[1][0] - a.velocity[0], other[1][1] - a.velocity[1]]
      if (!rel || !relV || dot(rel, relV) > 0 || Math.hypot(...rel) > NOTICE) {
        a.yielding = null
        a.target = 0
      }
    }

    // New encounters. Someone already stepping aside is seen to move, so the
    // other keeps their line; otherwise a coin decides who gives way.
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i]
      if (
        viewer &&
        a.yielding === null &&
        onCourse(a.position, a.velocity, viewer.position, viewer.velocity)
      )
        this.giveWay(a, VIEWER)
      for (let j = i + 1; j < agents.length; j++) {
        const b = agents[j]
        if (a.yielding !== null || b.yielding !== null) continue
        if (!onCourse(a.position, a.velocity, b.position, b.velocity)) continue
        const [first, second] = Math.random() < 0.5 ? [a, b] : [b, a]
        // The one picked to give way is on their phone: the other expected them to, so nobody does.
        if (!this.giveWay(first, first === a ? j : i) && !this.absorbed(first))
          this.giveWay(second, second === a ? j : i)
      }
    }

    for (const a of agents) {
      // A target that has walked into a planter is abandoned for the route.
      if (a.target !== 0 && this.footing.blocked(this.at(a, a.target), 0)) a.target = 0
      // Back to the line once the look round is over.
      if (a.reader && a.yielding === null && t >= a.startledUntil) a.target = 0
      const move = Math.max(-SHIFT * dt, Math.min(SHIFT * dt, a.target - a.offset))
      a.offset += move
    }
    separate(agents, viewer)

    for (const a of agents) {
      const next = fold(this.at(a, a.offset), cell)
      // The shortest way round, so crossing the seam is a step, not a leap across the cell.
      const moved = image(cell, [next[0] - a.position[0], next[1] - a.position[1]])
      a.velocity = dt > 0 ? [moved[0] / dt, moved[1] / dt] : [0, 0]
      a.position = next
      // A bump is the moment contact begins: leaning on someone is not a fresh bump every frame.
      const touched = viewer !== null && touching(viewer, next, a.touched ? RELEASE : 0)
      if (touched && !a.touched) a.heedUntil = t + HEED
      a.touched = touched
      const slack = CONTACT + (a.contact ? RELEASE : 0)
      const contact =
        touched ||
        agents.some(
          (b) => b !== a && Math.hypot(b.position[0] - next[0], b.position[1] - next[1]) < slack,
        )
      if (contact && !a.contact && this.absorbed(a)) this.startle(a, t)
      a.contact = contact
    }
  }

  /** Walked into someone: veers to a free side and looks round for LOOK seconds. */
  private startle(a: Agent, t: number): void {
    a.startledUntil = t + LOOK
    a.yielding = null
    const first = Math.random() < 0.5 ? 1 : -1
    const side = [first, -first].find((s) => !this.footing.blocked(this.at(a, s * SWERVE), 0))
    if (side) a.target = side * SWERVE
  }
}
