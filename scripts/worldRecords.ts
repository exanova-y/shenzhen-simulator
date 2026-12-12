// Reads the world back from its Blender objects (scripts/worldObjects.ts builds them): each
// object's transform gives its record's position, turn and size; fields an object cannot
// show come from the record it carries.
import { SHACK } from '../src/street/shacks.ts'
import type { Point } from '../src/street/types.ts'
import type { BayRecord, World } from '../src/street/world.ts'
import { MAST, type Anchor } from '../src/street/zipline.ts'
import { flat, SOLAR_LIFT, type Thing } from './worldObjects.ts'

/** A point carried along with its object: turned by `turn` about `from`, then moved to `to`. */
function carry(p: Point, from: Point, to: Point, turn: number): Point {
  const [dx, dy] = [p[0] - from[0], p[1] - from[1]]
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [to[0] + dx * c - dy * s, to[1] + dx * s + dy * c]
}

/** The world as the objects now stand; `old` fills anything the objects cannot hold. */
export function world(objects: Thing[], old: World): World {
  // Kept in the order they were built; a duplicate follows the thing it was copied from.
  const read = objects.map(settle).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
  const of = <T>(kind: string) => read.filter((t) => t.kind === kind) as (Thing & { record: T })[]
  // An unmoved thing keeps its record as written: turning it back through cos and sin
  // would shift its last digits.
  const each = <T>(kind: string, place: (t: Thing & { record: T }) => T) =>
    of<T>(kind).map((t) => (t.still ? t.record : place(t)))
  const points = (t: Thing) => (t.points ?? []).map(flat)
  const one = <T>(kind: string, fallback: T, place: (t: Thing & { record: T }) => T) => {
    const [found] = of<T>(kind)
    return found ? place(found) : fallback
  }
  return {
    plants: each<World['plants'][number]>('plants', (t) => ({
      ...t.record,
      species: (t.asset ?? t.record.species) as never,
      position: t.location,
      turn: t.rotation,
      height: t.scale[2],
    })),
    beds: each<World['beds'][number]>('beds', (t) => ({
      ...t.record,
      center: flat(t.location),
      angle: t.rotation,
      length: t.scale[0],
      width: t.scale[1],
    })),
    strips: of('strips').map(points),
    water: {
      basins: of('basins').map(points),
      banks: of('banks').map(points),
      bridges: each<World['water']['bridges'][number]>('bridges', (t) => ({
        ...t.record,
        center: flat(t.location),
        angle: t.rotation,
        span: t.scale[1],
      })),
      seats: each<World['water']['seats'][number]>('seats', (t) => ({
        ...t.record,
        position: flat(t.location),
        angle: t.rotation,
      })),
    },
    boats: each<World['boats'][number]>('boats', (t) => ({
      ...t.record,
      center: flat(t.location),
      angle: t.rotation,
    })),
    bays: each<BayRecord>('bays', (t) => {
      const along: Point = [Math.cos(t.rotation), Math.sin(t.rotation)]
      // The wall's outward side keeps the hand it had: left or right of `along`.
      const { along: a, normal: n } = t.record
      const side = Math.sign(a[0] * n[1] - a[1] * n[0]) || 1
      return {
        ...t.record,
        center: flat(t.location),
        along,
        normal: [-along[1] * side, along[0] * side],
        width: t.scale[0],
      }
    }),
    spans: each<World['spans'][number]>('spans', (t) => {
      const [high, low] = (t.points ?? []) as Anchor[]
      return { ...t.record, high, low, decks: [high[2] - MAST, low[2] - MAST] }
    }),
    solar: each<World['solar'][number]>('solar', (t) => {
      const r = t.record
      const [to, turn] = [flat(t.location), t.rotation - r.angle]
      return {
        ...r,
        centre: to,
        angle: t.rotation,
        deck: t.location[2] - SOLAR_LIFT,
        mast: carry(r.mast, r.centre, to, turn),
        cell: carry(r.cell, r.centre, to, turn),
      }
    }),
    shacks: each<World['shacks'][number]>('shacks', (t) => ({
      ...t.record,
      centre: flat(t.location),
      angle: t.rotation,
      deck: t.location[2] - SHACK.eaves / 2,
    })),
    guards: each<World['guards'][number]>('guards', (t) => ({
      ...t.record,
      at: flat(t.location),
      deck: t.location[2],
      heading: t.rotation,
    })),
    chairs: each<World['chairs'][number]>('chairs', (t) => ({
      ...t.record,
      at: flat(t.location),
      deck: t.location[2],
      angle: t.rotation,
    })),
    psa: one('psa', old.psa, (t) => ({ ...t.record, at: flat(t.location), facing: t.rotation })),
    flautist: one('flautist', old.flautist, (t) => ({
      ...t.record,
      at: flat(t.location),
      facing: t.rotation,
    })),
  }
}

/** world.json's text. Six decimals: a micrometre, short enough to read in a diff, close
 * enough that the walls' unit vectors stay unit. */
export function serialize(w: World): string {
  const round = (_: string, v: unknown) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)
  // Keys in one order, whichever script wrote the world, so a diff shows only what moved.
  const { beds, strips, plants, water, boats, bays, spans, solar, shacks, guards, chairs } = w
  const ordered = {
    beds,
    strips,
    plants,
    water,
    boats,
    bays,
    spans,
    solar,
    shacks,
    guards,
    chairs,
    psa: w.psa,
    flautist: w.flautist,
  }
  return JSON.stringify(ordered, round, 1) + '\n'
}

const TOLERANCE = 1e-4 // m or rad: Blender keeps transforms in single precision
const near = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]) < TOLERANCE)
/** The nearest way to write `angle` to `from`: Blender gives turns in (−π, π]. */
const wound = (angle: number, from: number) =>
  from + Math.atan2(Math.sin(angle - from), Math.cos(angle - from))

/** An object back in the pose it was built in, exactly, if it has not been moved from it. */
function settle(t: Thing): Thing {
  const { basis } = t
  if (!basis) return t
  const rotation = wound(t.rotation, basis.rotation)
  const still =
    near(t.location, basis.location) &&
    near([rotation], [basis.rotation]) &&
    near(t.scale, basis.scale) &&
    (t.points ?? []).length === (basis.points ?? []).length &&
    (t.points ?? []).every((p, i) => near(p, basis.points![i]))
  return still ? { ...t, ...basis, still } : { ...t, rotation }
}
