// The world's placed things (src/street/world.ts) as Blender objects and back. Each record
// becomes one object: a box, an arrow, a curve, or an instance of its plant model; its
// position, turn and size are the object's transform, and the record rides along whole as
// a custom property, so every field Blender does not show comes back unchanged. A thing
// duplicated in Blender is a new record; a deleted one is gone.
import { BED } from '../src/street/greenery.ts'
import { SHACK } from '../src/street/shacks.ts'
import type { Point } from '../src/street/types.ts'
import type { World } from '../src/street/world.ts'
import { row } from '../src/street/ziplineSolarCells.ts'

type Triple = [number, number, number]
export type Shape = 'box' | 'arrow' | 'curve' | 'asset'

/** One object, as built and as read back: street metres, x east, y north, z up. */
export interface Thing {
  kind: string
  record: unknown
  shape: Shape
  /** the plant's species, whose model the object instances */
  asset?: string
  location: Triple
  /** about z, radians from east */
  rotation: number
  scale: Triple
  /** a curve's points, in street metres */
  points?: Triple[]
  closed?: boolean
  /** its place in its kind's list, kept so shop signs and doors stay with their bays */
  order?: number
  /** the pose it was built in; an object that still stands there keeps its record exactly */
  basis?: Pick<Thing, 'location' | 'rotation' | 'scale' | 'points'>
  /** read back still in its basis pose */
  still?: boolean
}

const BRIDGE = { width: 3, top: 0.24 } // as physics/relief.ts's deck
const BAY = { depth: 0.3, height: 3.2 }
export const SOLAR_LIFT = 0.3 // m: a solar row's box centre above its roof
const SOIL = BED.height + 0.01 // the strips lie just on the beds' soil

const at = (p: Point, z = 0): Triple => [p[0], p[1], z]
export const flat = (t: Triple): Point => [t[0], t[1]]
const posed = (
  kind: string,
  record: unknown,
  shape: Shape,
  location: Triple,
  rotation = 0,
  scale: Triple = [1, 1, 1],
): Thing => ({ kind, record, shape, location, rotation, scale })
const curve = (kind: string, record: unknown, points: Triple[], closed = false): Thing => ({
  ...posed(kind, record, 'curve', [0, 0, 0]),
  points,
  closed,
})

/** Every placed thing in the world as an object to build. */
export function things(w: World): Thing[] {
  const all: Thing[] = [
    ...w.plants.map((p) => ({
      ...posed('plants', p, 'asset', p.position, p.turn, [p.height, p.height, p.height] as Triple),
      asset: p.species,
    })),
    ...w.beds.map((b) =>
      posed('beds', b, 'box', at(b.center, BED.height / 2), b.angle, [
        b.length,
        b.width,
        BED.height,
      ]),
    ),
    ...w.strips.map((s) =>
      curve(
        'strips',
        null,
        s.map((p) => at(p, SOIL)),
      ),
    ),
    ...w.water.basins.map((b) =>
      curve(
        'basins',
        null,
        b.map((p) => at(p)),
        true,
      ),
    ),
    ...w.water.banks.map((b) =>
      curve(
        'banks',
        null,
        b.map((p) => at(p)),
      ),
    ),
    ...w.water.bridges.map((b) =>
      posed('bridges', b, 'box', at(b.center, BRIDGE.top / 2), b.angle, [
        BRIDGE.width,
        b.span,
        BRIDGE.top,
      ]),
    ),
    ...w.water.seats.map((s) => posed('seats', s, 'arrow', at(s.position), s.angle)),
    ...w.boats.map((b) => posed('boats', b, 'arrow', at(b.center), b.angle)),
    ...w.bays.map((b) =>
      posed('bays', b, 'box', at(b.center, BAY.height / 2), Math.atan2(b.along[1], b.along[0]), [
        b.width,
        BAY.depth,
        BAY.height,
      ]),
    ),
    ...w.spans.map((s) => curve('spans', s, [s.high, s.low])),
    ...w.solar.map((r) =>
      posed('solar', r, 'box', at(r.centre, r.deck + SOLAR_LIFT), r.angle, [
        ...row(r.panels),
        0.6,
      ] as Triple),
    ),
    ...w.shacks.map((s) =>
      posed('shacks', s, 'box', at(s.centre, s.deck + SHACK.eaves / 2), s.angle, [
        SHACK.width,
        SHACK.depth,
        SHACK.eaves,
      ]),
    ),
    ...w.guards.map((g) => posed('guards', g, 'arrow', at(g.at, g.deck), g.heading)),
    ...w.chairs.map((c) => posed('chairs', c, 'arrow', at(c.at, c.deck), c.angle)),
    posed('psa', w.psa, 'arrow', at(w.psa.at), w.psa.facing),
    posed('flautist', w.flautist, 'arrow', at(w.flautist.at), w.flautist.facing),
  ]
  const counts = new Map<string, number>()
  return all.map((t) => {
    const order = counts.get(t.kind) ?? 0
    counts.set(t.kind, order + 1)
    const { location, rotation, scale, points } = t
    return { ...t, order, basis: { location, rotation, scale, points } }
  })
}
