/**
 * Electric scooters weaving down the mall lanes. Each travels 250 ± 50 m, lane
 * to lane (itinerary.ts), and is then replaced by another on a random lane, so
 * the stream never dries up. Riders do not steer round anyone: they zigzag on a
 * wandering sine and honk at anyone in the way, shout too at a viewer, and stop
 * dead if they hit the viewer anyway. No three.js.
 */
import { COMPLAINTS, WARNINGS, type Heckle, type Rider } from '../street/escooters.ts'
import { seeded } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import { footed, type Footing, type Ground } from './footing.ts'
import type { Viewer } from './contact.ts'
import { onward, station, TRIP } from './itinerary.ts'
import { jolt } from './jolt.ts'
import { milestones } from './pacing.ts'
import { fold, image, type Cell } from './torus.ts'
import { inWay, oncoming } from './warning.ts'

const SPEED = [4.5, 7] // m/s; a shared scooter's 25 km/h cap is 6.9 m/s
const SWING = [0.6, 1.6] // metres either side of the lane at the widest weave
const WEAVE = [0.9, 2.2] // rad/s; how fast the weave swings, drifting within this range
const RELAX = 1.5 // seconds clear of the viewer before the horn is primed again
const TOUCH = 0.75 // metres between centres: deck or bars against shoulders
const PART = 0.5 // metres beyond touching before the rider can hit the same viewer again
const STALL = 0.9 // seconds a rider stands after a collision
const SHOUT = 2.2 // seconds a shout stays in its bubble
const LEAN = 0.12 // rad of lean per rad/s of turn

export type Alarm =
  { kind: 'honk'; distance: number } | { kind: 'shout'; distance: number; heckle: Heckle }

export interface Scooter {
  rider: Rider
  route: Point[]
  marks: number[]
  /** metres along the route */
  along: number
  /** metres still to ride before leaving the mall */
  trip: number
  speed: number
  phase: number
  rate: number
  swing: number
  position: Point
  velocity: Point
  /** unit direction of travel */
  heading: Point
  /** rad, positive to the left */
  lean: number
  /** a warning has been given on this approach */
  warned: boolean
  clearSince: number
  stalledUntil: number
  shout: { heckle: Heckle; until: number } | null
  /** just launched: its first step places it without a leap in velocity */
  fresh: boolean
  /** unit direction of the lane where it rides: where the rider means to go, weave aside */
  course: Point
  /** still touching the viewer after a hit; another hit needs them to part first */
  struck: boolean
}

const between = (random: () => number, [lo, hi]: number[]) => lo + random() * (hi - lo)

export class Fleet {
  readonly scooters: Scooter[]
  private random = seeded(47)
  private lanes: Point[][]
  /** what the riders run on: walls to keep off, and the height to ride at */
  readonly footing: Footing
  private cell: Cell | null = null
  /** everyone else on the mall a rider may honk at: walkers, not the viewer */
  private bystanders: () => Viewer[]

  constructor(riders: Rider[], lanes: Point[][], ground: Ground, bystanders = (): Viewer[] => []) {
    this.lanes = lanes
    this.footing = footed(ground)
    this.bystanders = bystanders
    this.scooters = riders.map((rider) => this.launch(rider, true))
  }

  /** A rider set off down a random lane; at the start, part-way along it, so the mall is not empty. */
  private launch(rider: Rider, scattered: boolean): Scooter {
    const r = this.random
    const lane = this.lanes[Math.floor(r() * this.lanes.length)] ?? [
      [0, 0],
      [1, 0],
    ]
    const route = r() < 0.5 ? lane : lane.toReversed()
    const marks = milestones(route)
    const along = scattered ? r() * marks[marks.length - 1] : 0
    const [point] = station(route, marks, along)
    return {
      rider,
      route,
      marks,
      along,
      // Part-way through a trip at the start, like the position.
      trip: between(r, TRIP) * (scattered ? r() : 1),
      speed: between(r, SPEED),
      phase: r() * Math.PI * 2,
      rate: between(r, WEAVE),
      swing: between(r, SWING),
      position: point,
      velocity: [0, 0],
      heading: [1, 0],
      lean: 0,
      warned: false,
      clearSince: 0,
      stalledUntil: -Infinity,
      shout: null,
      fresh: true,
      course: [1, 0],
      struck: false,
    }
  }

  /** Advances every scooter; returns the horns and shouts the viewer should hear. */
  step(time: number, dt: number, viewer: Viewer | null, cell: Cell | null = null): Alarm[] {
    const alarms: Alarm[] = []
    this.cell = cell
    this.scooters.forEach((s, i) => {
      if (s.trip <= 0) s = this.scooters[i] = this.launch(s.rider, false)
      if (s.shout && time > s.shout.until) s.shout = null
      if (time >= s.stalledUntil) this.ride(s, dt)
      else s.velocity = [0, 0]
      this.heed(s, time, viewer, alarms)
    })
    return alarms
  }

  private ride(s: Scooter, dt: number): void {
    const r = this.random
    s.along += s.speed * dt
    s.trip -= s.speed * dt
    const end = s.marks[s.marks.length - 1]
    if (s.along >= end) {
      s.route = onward(this.lanes, s.route)
      s.marks = milestones(s.route)
      s.along -= end
    }
    // The weave's tempo drifts, so no two swings are alike.
    s.rate = Math.min(WEAVE[1], Math.max(WEAVE[0], s.rate + (r() - 0.5) * 3 * dt))
    s.phase += s.rate * dt
    const [centre, normal] = station(s.route, s.marks, s.along)
    s.course = [normal[1], -normal[0]]
    let offset = s.swing * (Math.sin(s.phase) + 0.3 * Math.sin(2.3 * s.phase + 1))
    const at = (o: number): Point => [centre[0] + normal[0] * o, centre[1] + normal[1] * o]
    // Pulled back toward the lane rather than through a planter.
    for (let k = 0; k < 3 && this.footing.blocked(at(offset), 0); k++) offset /= 2
    // Folded into the torus cell, if any, and moved the shortest way round (throng.ts does the same).
    const next = fold(at(offset), this.cell)
    const moved = image(this.cell, [next[0] - s.position[0], next[1] - s.position[1]])
    const velocity: Point = [moved[0] / dt, moved[1] / dt]
    const speed = Math.hypot(...velocity)
    if (speed > 0.5 && !s.fresh) {
      const heading: Point = [velocity[0] / speed, velocity[1] / speed]
      const turn = (s.heading[0] * heading[1] - s.heading[1] * heading[0]) / dt
      s.lean += (Math.max(-0.35, Math.min(0.35, LEAN * turn)) - s.lean) * Math.min(1, 6 * dt)
      s.heading = heading
    }
    s.position = next
    s.velocity = s.fresh ? [0, 0] : velocity
    s.fresh = false
  }

  /** Honks once at anyone in the way, shouts too at the viewer, and stops on hitting the viewer. */
  private heed(s: Scooter, time: number, viewer: Viewer | null, alarms: Alarm[]): void {
    const distance = viewer
      ? Math.hypot(s.position[0] - viewer.position[0], s.position[1] - viewer.position[1])
      : Infinity
    const pick = (lines: Heckle[]) => lines[Math.floor(this.random() * lines.length)]
    if (s.struck && distance > TOUCH + PART) s.struck = false
    if (distance < TOUCH && !s.struck) {
      s.struck = true
      s.stalledUntil = time + STALL
      jolt.at = time
      s.shout = { heckle: pick(COMPLAINTS), until: time + SHOUT }
      alarms.push({ kind: 'shout', distance, heckle: s.shout.heckle })
      return
    }
    const going = time < s.stalledUntil ? 0 : s.speed
    const ahead = (body: Viewer) => inWay(s.position, s.course, going, body)
    const atViewer = !!viewer && ahead(viewer)
    const threat = atViewer || this.bystanders().some(ahead)
    if (threat && !s.warned) {
      s.warned = true
      // Heard only by a viewer on the street; walkers are honked at but not shouted at, and a
      // viewer walking the rider's way is overtaken with a honk alone.
      if (viewer) alarms.push({ kind: 'honk', distance })
      if (atViewer && oncoming(s.course, viewer)) {
        s.shout = { heckle: pick(WARNINGS), until: time + SHOUT }
        alarms.push({ kind: 'shout', distance, heckle: s.shout.heckle })
      }
    }
    if (threat) s.clearSince = time
    else if (time - s.clearSince > RELAX) s.warned = false
  }
}
