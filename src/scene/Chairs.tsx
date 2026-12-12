import { useMemo } from 'react'
import { Matrix4 } from 'three'
import type { Chair } from '../street/posts.ts'
import { Batch, type Placement } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

// Metres, in the chair's frame: the seat faces +x, z up from the roof.
export const SEAT = 0.44 // top of the seat, where a seated guard's figure stands
const PLATE = 0.04
const SIDE = 0.44
const LEG = 0.035
const BACK = 0.42 // rise of the back above the seat
// On its back: a quarter turn about y lays the back flat; lifted by its thickness and lean.
const FALLEN = { turn: -Math.PI / 2, lift: SIDE / 2 + PLATE }

/** The parts of one chair, as (centre, size), seat facing +x. */
const PARTS: [number[], number[]][] = [
  [
    [0, 0, SEAT - PLATE / 2],
    [SIDE, SIDE, PLATE],
  ],
  [
    [-SIDE / 2, 0, SEAT + BACK / 2],
    [PLATE, SIDE, BACK],
  ],
  ...[-1, 1].flatMap((u) =>
    [-1, 1].map((v): [number[], number[]] => [
      [(u * (SIDE - LEG)) / 2, (v * (SIDE - LEG)) / 2, (SEAT - PLATE) / 2],
      [LEG, LEG, SEAT - PLATE],
    ]),
  ),
]

function placements(chairs: Chair[]): Placement[] {
  return chairs.flatMap(({ at, deck, angle, color, tipped }) => {
    const base = new Matrix4()
      .makeTranslation(at[0], at[1], deck + (tipped ? FALLEN.lift : 0))
      .multiply(new Matrix4().makeRotationZ(angle))
      .multiply(new Matrix4().makeRotationY(tipped ? FALLEN.turn : 0))
    return PARTS.map(([[x, y, z], [w, d, h]]) => ({
      matrix: base
        .clone()
        .multiply(new Matrix4().makeTranslation(x, y, z))
        .multiply(new Matrix4().makeScale(w, d, h)),
      color,
    }))
  })
}

/** Every moulded plastic chair on the roofs, upright or knocked over: one draw call. */
export function Chairs({ chairs }: { chairs: Chair[] }) {
  const items = useMemo(() => placements(chairs), [chairs])
  return (
    <Batch items={items} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <Paint color={CHROMA.chairs.chair} />
    </Batch>
  )
}
