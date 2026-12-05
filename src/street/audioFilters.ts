/**
 * The loudspeakers some stores put out on the paving beside their door, and
 * what each is playing. Every store with one runs the same playlist on
 * a loop (acoustics/catalogue.ts) from its own point in it, so neighbours play
 * different songs. No three.js.
 */
import { LOOP, PLAYLIST, programme, type Track } from '../acoustics/catalogue.ts'
import type { Bay } from './storefronts.ts'
import type { Point } from './types.ts'

/** Share of stores with a loudspeaker out front. */
export const SHARE = 0.4
/** In the bay's frame, metres: beside the door (which spans ±0.9 m) and out on the paving. */
export const BESIDE = 1.5
export const OUT = 0.9
/** Metres within which the nearest speaker is heard; it fades out toward here (loudspeaker.ts). */
export const REACH = 30

export interface Amplifier {
  /** the store's bay, which Amplifiers.tsx stands the cabinet on */
  bay: Bay
  /** where the cabinet stands, street coordinates */
  at: Point
  /** s into the playlist loop at time 0, and the store's own beat, Hz */
  phase: number
  beat: number
}

/** A fixed draw in [0, 1) from an integer: the same store always gets the same answer. */
function hash(n: number, salt: number): number {
  let h = Math.imul(n ^ salt, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32
}

/** Where a bay's cabinet stands: beside the door, out on the paving. */
const cabinet = (bay: Bay): Point => [
  bay.center[0] + bay.along[0] * BESIDE + bay.normal[0] * OUT,
  bay.center[1] + bay.along[1] * BESIDE + bay.normal[1] * OUT,
]

/**
 * The stores (not building entrances) that have a loudspeaker, and where it
 * stands. No cabinet stands within REACH of a `quiet` point (the lakeside pair's
 * seats, so the music never talks over them): one drawn there moves to the
 * nearest store without one that is out of reach, keeping its song and beat.
 */
export function amplifiers(
  bays: Bay[],
  doors: Map<number, unknown>,
  quiet: Point[] = [],
): Amplifier[] {
  const heard = (p: Point) => quiet.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < REACH)
  const drawn = bays.flatMap((_, i) => (doors.has(i) || hash(i, 1) >= SHARE ? [] : [i]))
  const taken = new Set(drawn.filter((i) => !heard(cabinet(bays[i]))))
  return drawn.map((i) => {
    let home = i
    if (!taken.has(i)) {
      const [x, y] = cabinet(bays[i])
      const away = (j: number) => {
        const [u, v] = cabinet(bays[j])
        return Math.hypot(u - x, v - y)
      }
      const free = bays
        .map((_, j) => j)
        .filter((j) => !doors.has(j) && !taken.has(j) && !heard(cabinet(bays[j])))
      home = free.reduce((best, j) => (away(j) < away(best) ? j : best), free[0] ?? i)
      taken.add(home)
    }
    const bay = bays[home]
    // 118–132 bpm: club tempos, a little apart so neighbouring cabinets do not pump in step.
    return { bay, at: cabinet(bay), phase: hash(i, 2) * LOOP, beat: (118 + hash(i, 3) * 14) / 60 }
  })
}

/** What the loudspeaker should play: the song at the nearest speaker within REACH, or null. */
export interface Cue {
  /** changes when the speaker or its song changes */
  key: string
  track: Track
  /** s into the track */
  at: number
  /** the speaker playing it, by index, where it stands (street coordinates) and how far off, m */
  store: number
  where: Point
  distance: number
}

/** `distance(at)` measures from the listener, so the caller decides how the street wraps. */
export function cue(
  speakers: Amplifier[],
  distance: (at: Point) => number,
  time: number,
): Cue | null {
  let store = -1
  let best = REACH
  speakers.forEach((speaker, i) => {
    const d = distance(speaker.at)
    if (d < best) [store, best] = [i, d]
  })
  if (store < 0) return null
  const { index, at } = programme(time + speakers[store].phase)
  const where = speakers[store].at
  return { key: `${store}:${index}`, track: PLAYLIST[index], at, store, where, distance: best }
}
