/**
 * People avoiding people. Each pedestrian follows their route but may stand off
 * it sideways. When two are on course to bump, one of them, picked at random,
 * sidesteps to a random side; the other sees them move and keeps their line.
 * The viewer counts as a person who never gives way. Bodies that still touch
 * are pushed apart. No three.js.
 */
import type { Walker } from '../street/crowd.ts'
import type { Point } from '../street/types.ts'
import type { Relief } from './collision.ts'
import { BODY, CONTACT, NOTICE, dot, onCourse, touching, type Viewer } from './contact.ts'
import { milestones, pace, type Pose } from './pacing.ts'

export { BODY }
const SIDESTEP = 0.9 // metres off the route; clears one body with the margin to spare
const SHIFT = 0.8 // m/s sideways
const HEED = 2 // seconds someone looks at the viewer after being bumped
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
}

export class Throng {
  readonly agents: Agent[]

  private relief: Relief

  constructor(walkers: Walker[], relief: Relief) {
    this.relief = relief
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
      }
    })
  }

  private at(a: Agent, offset: number): Point {
    return [
      a.pose.point[0] + a.pose.normal[0] * offset,
      a.pose.point[1] + a.pose.normal[1] * offset,
    ]
  }

  /** Starts `a` sidestepping for `other` to a random free side; false if both sides are blocked. */
  private giveWay(a: Agent, other: number): boolean {
    const first = Math.random() < 0.5 ? 1 : -1
    for (const side of [first, -first]) {
      if (this.relief.blocked(this.at(a, side * SIDESTEP), 0)) continue
      a.yielding = other
      a.target = side * SIDESTEP
      return true
    }
    return false
  }

  /** Advances everyone to time t, dt seconds after the last step. */
  step(t: number, dt: number, viewer: Viewer | null): void {
    const { agents } = this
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
        if (!this.giveWay(first, first === a ? j : i)) this.giveWay(second, second === a ? j : i)
      }
    }

    for (const a of agents) {
      // A target that has walked into a planter is abandoned for the route.
      if (a.target !== 0 && this.relief.blocked(this.at(a, a.target), 0)) a.target = 0
      const move = Math.max(-SHIFT * dt, Math.min(SHIFT * dt, a.target - a.offset))
      a.offset += move
    }
    this.separate(viewer)

    for (const a of agents) {
      const next = this.at(a, a.offset)
      a.velocity =
        dt > 0 ? [(next[0] - a.position[0]) / dt, (next[1] - a.position[1]) / dt] : [0, 0]
      a.position = next
      // A bump is the moment contact begins: leaning on someone is not a fresh bump every frame.
      const touched = viewer !== null && touching(viewer, next, a.touched ? RELEASE : 0)
      if (touched && !a.touched) a.heedUntil = t + HEED
      a.touched = touched
    }
  }

  /** Pushes overlapping bodies apart along their route normals; the viewer does not budge. */
  private separate(viewer: Viewer | null): void {
    const { agents } = this
    const push = (a: Agent, from: Point, share: number, tie: number) => {
      const p = this.at(a, a.offset)
      const gap = Math.hypot(p[0] - from[0], p[1] - from[1])
      if (gap >= CONTACT) return
      // Head-on, the normal has no component along the gap: break the tie by index.
      const along =
        gap > 1e-6
          ? ((p[0] - from[0]) * a.pose.normal[0] + (p[1] - from[1]) * a.pose.normal[1]) / gap
          : 0
      const side = Math.abs(along) > 0.2 ? Math.sign(along) : tie
      a.offset += side * (CONTACT - gap) * share
    }
    for (let i = 0; i < agents.length; i++) {
      if (viewer) push(agents[i], viewer.position, 1, 1)
      for (let j = i + 1; j < agents.length; j++) {
        const pi = this.at(agents[i], agents[i].offset)
        const pj = this.at(agents[j], agents[j].offset)
        push(agents[i], pj, 0.5, 1)
        push(agents[j], pi, 0.5, -1)
      }
    }
  }
}
