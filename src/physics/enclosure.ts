/**
 * Roof furniture as solids: the shacks' walls, door, floor and roof, and the
 * solar rows and their battery cabinets. Laid out in the same local frames the
 * scene draws, so the picture and the walls agree. No three.js.
 */
import { local, rectangle } from '../street/plotter.ts'
import { contains } from '../street/polygon.ts'
import { PANEL, row, type Photovoltaic } from '../street/ziplineSolarCells.ts'
import { FITTINGS, SHACK, type Shack } from '../street/shacks.ts'
import type { Chair, Post } from '../street/posts.ts'
import type { Point } from '../street/types.ts'
import { solid, type Solid } from './relief.ts'

/** The door's centre along the front wall: off to one side, leaving the far side for the bench. */
export const DOORWAY = -SHACK.width / 4
export const CABINET = { width: 0.7, depth: 0.5, height: 1.3 }
const OVERHANG = 0.2 // m of roof beyond the walls

/** A `width` × `depth` piece at local (x, y) in a shack's or row's frame. */
function piece(origin: Point, angle: number, [x, y]: Point, width: number, depth: number) {
  return rectangle(local(origin, angle, [x, y]), angle, width, depth)
}

/** The walls a walker bumps into, as (x, y, width, depth) in the shack's frame; the door is a gap. */
export function walls(): [number, number, number, number][] {
  const { width: w, depth: d, wall: t, door } = SHACK
  const left = DOORWAY - door / 2 + w / 2 // length of front wall left of the door
  const right = w / 2 - (DOORWAY + door / 2)
  return [
    [0, d / 2 - t / 2, w, t],
    [-w / 2 + t / 2, 0, t, d],
    [w / 2 - t / 2, 0, t, d],
    [-w / 2 + left / 2, -d / 2 + t / 2, left, t],
    [w / 2 - right / 2, -d / 2 + t / 2, right, t],
  ]
}

function shack({ centre, angle, deck }: Shack): Solid[] {
  const { width: w, depth: d, wall: t, door } = SHACK
  const at = (x: number, y: number, a: number, b: number) => piece(centre, angle, [x, y], a, b)
  const solids = walls().map(([x, y, a, b]) =>
    solid('mass', at(x, y, a, b), deck + SHACK.eaves, 'metal'),
  )
  // The lintel and the roof overhang the walker, who passes beneath while upright.
  solids.push({
    ...solid('mass', at(DOORWAY, -d / 2 + t / 2, door, t), deck + SHACK.eaves, 'metal'),
    bottom: deck + SHACK.lintel,
  })
  solids.push({
    ...solid('mass', at(0, 0, w + OVERHANG * 2, d + OVERHANG * 2), deck + SHACK.ridge, 'metal'),
    bottom: deck + SHACK.eaves,
  })
  solids.push(solid('mass', at(0, 0, w - t * 2, d - t * 2), deck + SHACK.floor, 'wood'))
  for (const {
    at: [x, y],
    size: [a, b, h],
  } of FITTINGS)
    solids.push(solid('mass', at(x, y, a, b), deck + SHACK.floor + h, 'wood'))
  return solids
}

function photovoltaic(r: Photovoltaic): Solid[] {
  const top = r.deck + PANEL.foot + PANEL.length * Math.sin(PANEL.tilt)
  const out = Math.atan2(r.cell[1] - r.mast[1], r.cell[0] - r.mast[0])
  return [
    solid('mass', rectangle(r.centre, r.angle, ...row(r.panels)), top, 'metal'),
    solid(
      'mass',
      rectangle(r.cell, out + Math.PI / 2, CABINET.width, CABINET.depth),
      r.deck + CABINET.height,
      'metal',
    ),
  ]
}

/** Every solid the roof furniture adds to the street's relief. */
export function furniture(shacks: Shack[], rows: Photovoltaic[]): Solid[] {
  return [...shacks.flatMap(shack), ...rows.flatMap(photovoltaic)]
}

/** The shack whose room the feet are in, if any: inside its walls and below its roof. */
export function within(shacks: Shack[], p: Point, feet: number): Shack | null {
  return (
    shacks.find(
      (s) =>
        feet > s.deck - 1 &&
        feet < s.deck + SHACK.eaves &&
        contains(rectangle(s.centre, s.angle, SHACK.width, SHACK.depth), p),
    ) ?? null
  )
}

const GUARD = { width: 0.6, height: 1.7 } // m: a body to bump into
const CHAIR = { side: 0.45, seat: 0.45, fallen: 0.9 } // m; a fallen chair lies its full height long

/** The guards as bodies and the chairs as low blocks; a seated guard's chair is under them. */
export function sentinels(guards: Post[], chairs: Chair[]): Solid[] {
  const bodies = guards.map(({ at, deck, heading, seated }) =>
    solid(
      'mass',
      rectangle(at, heading, GUARD.width, GUARD.width),
      deck + GUARD.height + (seated ? CHAIR.seat : 0),
    ),
  )
  const seats = chairs.map(({ at, deck, angle, tipped }) =>
    solid(
      'mass',
      rectangle(at, angle, tipped ? CHAIR.fallen : CHAIR.side, CHAIR.side),
      deck + CHAIR.seat,
    ),
  )
  return [...bodies, ...seats]
}
