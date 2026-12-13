/*
 * StallSampans: in the flooded street every shop trades from a sampan (street/stalls.ts): a 6 m
 * hull, a canopy over the stern half, the shop's own sign board on top, and its keeper amidships,
 * a ware held out level or arms at the sides (stallRigging.ts). Half lie moored along their own
 * walls; the other half are out on the main waterway, in two lanes either side of the vendors'
 * sampans, each keeping to its right. Eighty-odd boats, so each part is one instanced batch
 * across all of them (FleetBatch.tsx), its copies following their boats every frame.
 */
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { ExtrudeGeometry, Matrix4, Vector3, Quaternion } from 'three'
import { sail, pointAt, length, type Voyage } from '../../physics/cruise.ts'
import { HULL } from '../../physics/index.ts'
import type { Cell } from '../../physics/torus.ts'
import type { Plank } from '../../street/boardwalk.ts'
import { lane, STALL_LANES } from '../../street/channels.ts'
import { entrances } from '../../street/entrances.ts'
import { seeded } from '../../street/polygon.ts'
import { stalls } from '../../street/stalls.ts'
import type { Street } from '../../street/types.ts'
import { WATER_LEVEL } from '../../street/water.ts'
import { bays as frontage } from '../../street/world.ts'
import { FleetBatch } from './FleetBatch.tsx'
import { toShape } from '../../scene/geometry.ts'
import { SHAPES, type Shape } from './hawkerAnatomy.ts'
import { signOf, signTextures } from '../../scene/signs.ts'
import { DEPTH, rig } from './stallRigging.ts'
import { Paint } from '../Paint.tsx'
import { CHROMA } from '../../chroma/gamut.ts'

const B = CHROMA.vendorSampan
// m/s per lane, the same for every boat in it, so none overtakes and none runs into the next.
const SPEEDS = [1.0, 1.25]
const UP = new Vector3(0, 0, 1)
const turn = new Quaternion()
const at = new Vector3()
const ONE = new Vector3(1, 1, 1)

/** The flooded street's shops, each a sampan: at its wall, or out trading on the waterway. */
export function StallSampans({
  street,
  planks,
  cell,
}: {
  street: Street
  planks: Plank[]
  cell: Cell
}) {
  const { rigging, boats, voyages, lanes } = useMemo(() => {
    const bays = frontage(street)
    const textures = signTextures()
    const fleet = stalls(bays, entrances(bays), planks, CHROMA.vendors)
    const boats = fleet.map((s) =>
      new Matrix4().compose(
        at.set(s.center[0], s.center[1], WATER_LEVEL),
        turn.setFromAxisAngle(UP, s.angle),
        ONE,
      ),
    )
    // −across runs with the axis, +across against it: each lane its own channel, sailed one way.
    const lanes = [lane(cell, -STALL_LANES), lane(cell, STALL_LANES)]
    const out = fleet.flatMap((s, boat) => (s.underway ? [boat] : []))
    const voyages = out.map((boat, i) => {
      const side = i % 2
      const total = length(lanes[side])
      const random = seeded(boat * 31 + 7)
      // Spread evenly along the lane, a little jitter so the spacing does not read as a grid.
      const s = (total * (Math.floor(i / 2) + 0.3 * random())) / Math.ceil(out.length / 2)
      const dir: 1 | -1 = side === 0 ? 1 : -1
      const { tangent } = pointAt(lanes[side], s)
      const voyage: Voyage = {
        channel: side,
        s,
        dir,
        speed: SPEEDS[side],
        heading: dir > 0 ? tangent : tangent + Math.PI,
        joined: null,
        random,
      }
      return { boat, voyage }
    })
    return { rigging: rig(fleet, (bay) => textures[signOf(bay)]), boats, voyages, lanes }
  }, [street, planks, cell])
  const hull = useMemo(
    () => new ExtrudeGeometry(toShape(HULL), { depth: DEPTH, bevelEnabled: false }),
    [],
  )

  useFrame(({ clock }, delta) => {
    // Capped like the walker's step, so a stalled tab does not carry a boat off its course.
    const dt = Math.min(delta, 0.1)
    for (const { boat, voyage } of voyages) {
      const [x, y] = sail(voyage, lanes, [], dt)
      // A slow heave, out of step boat to boat.
      const z = WATER_LEVEL + 0.03 * Math.sin(clock.elapsedTime * 0.9 + boat)
      boats[boat].compose(at.set(x, y, z), turn.setFromAxisAngle(UP, voyage.heading), ONE)
    }
  })

  return (
    <>
      <FleetBatch items={rigging.hulls} boats={boats} castShadow>
        <primitive object={hull} attach="geometry" />
        <Paint color={B.hull} />
      </FleetBatch>
      <FleetBatch items={rigging.wood} boats={boats}>
        <boxGeometry />
        <Paint color={B.rib} />
      </FleetBatch>
      <FleetBatch items={rigging.canopies} boats={boats} castShadow>
        <boxGeometry />
        <Paint color={B.weaveLight} />
      </FleetBatch>
      <FleetBatch items={rigging.wares} boats={boats}>
        <boxGeometry />
        <Paint color={B.crate} />
      </FleetBatch>
      {(Object.keys(rigging.figures) as Shape[]).map((shape) => (
        <FleetBatch key={shape} items={rigging.figures[shape]} boats={boats}>
          {/* Shared with the vendor sampan's crew: not this batch's to dispose of. */}
          <primitive object={SHAPES[shape]} attach="geometry" dispose={null} />
          {/* White, so each copy takes its own colour: skin, cloth, hair. */}
          <Paint color={CHROMA.batch.untinted} />
        </FleetBatch>
      ))}
      {[...rigging.signs].map(([text, boards]) => (
        <FleetBatch key={text.uuid} items={boards} boats={boats}>
          <boxGeometry />
          {/* Unlit, like the shop boards it stands in for. */}
          <meshBasicMaterial map={text} toneMapped={false} />
        </FleetBatch>
      ))}
    </>
  )
}
