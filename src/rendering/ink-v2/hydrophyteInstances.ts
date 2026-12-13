// Where each copy of the water plants' unit shapes (hydrophyteForms.ts) goes: the
// placements of street/aquaticFlora.ts turned into one list of matrices per shape,
// each list one draw call in AquaticFlora.tsx.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { CHROMA } from '../../chroma/gamut.ts'
import type { AquaticFlora } from '../../street/aquaticFlora.ts'
import type { Point } from '../../street/types.ts'
import { WATER_LEVEL } from '../../street/water.ts'
import type { Placement } from '../../scene/Batch.tsx'

const COLOUR = CHROMA.aquaticFlora
// Pads ride 2 cm above the water so the two never fight for the same depth.
const AFLOAT = WATER_LEVEL + 0.02
const STALK = 0.012 // metres: radius of a lotus stalk
const POD = 0.05 // metres: radius of a lotus seed pod's flat top
const upright = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)

/** The same pick for the same place, so tints do not shuffle between loads. */
function pick<T>(choices: readonly T[], [x, y]: Point): T {
  const hash = Math.abs(Math.floor(x * 73.1 + y * 37.7))
  return choices[hash % choices.length]
}

function placed(x: number, y: number, z: number, turn: Quaternion, scale: Vector3, color?: string) {
  return { matrix: new Matrix4().compose(new Vector3(x, y, z), turn, scale), color }
}

const yaw = (angle: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle)

export interface HydrophyteInstances {
  laminae: Placement[]
  rims: Placement[]
  victoriaFlowers: Placement[]
  leaves: Placement[]
  stalks: Placement[]
  lotusFlowers: Placement[]
  pods: Placement[]
  reeds: Placement[]
}

export function hydrophyteInstances(flora: AquaticFlora): HydrophyteInstances {
  const out: HydrophyteInstances = {
    laminae: [],
    rims: [],
    victoriaFlowers: [],
    leaves: [],
    stalks: [],
    lotusFlowers: [],
    pods: [],
    reeds: [],
  }
  for (const { center, radius, lip, angle, bloom } of flora.pads) {
    const [x, y] = center
    // The face lies at z = 0 in its shape, so the lip's height can scale the pair alike.
    const scale = new Vector3(radius, radius, lip)
    out.laminae.push(placed(x, y, AFLOAT, yaw(angle), scale, pick(COLOUR.pads, center)))
    out.rims.push(placed(x, y, AFLOAT, yaw(angle), scale))
    if (!bloom) continue
    // Off the middle, away from the notch: the flower opens resting on its own pad.
    const [bx, by] = [x - Math.cos(angle) * radius * 0.4, y - Math.sin(angle) * radius * 0.4]
    const size = new Vector3(1.2, 1.2, 1.2)
    out.victoriaFlowers.push(
      placed(bx, by, AFLOAT + 0.01, yaw(angle * 3), size, COLOUR.victoria[bloom]),
    )
  }
  const stalk = (x: number, y: number, height: number) => {
    // From a little under the surface, so no gap shows where it leaves the water.
    const length = height + 0.1
    out.stalks.push(
      placed(x, y, WATER_LEVEL - 0.1 + length / 2, upright, new Vector3(STALK, length, STALK)),
    )
  }
  for (const { center, radius, height, cup, tilt, angle } of flora.leaves) {
    const [x, y] = center
    const turn = new Quaternion().setFromEuler(new Euler(tilt, 0, angle, 'ZXY'))
    const scale = new Vector3(radius, radius, cup)
    out.leaves.push(placed(x, y, WATER_LEVEL + height, turn, scale, pick(COLOUR.leaves, center)))
    stalk(x, y, height)
  }
  for (const { center, height, flower, dried } of flora.scapes) {
    const [x, y] = center
    stalk(x, y, height)
    const top = WATER_LEVEL + height
    const podColour = COLOUR.pod[dried ? 1 : 0]
    out.pods.push(placed(x, y, top + 0.03, upright, new Vector3(POD, 0.06, POD), podColour))
    if (flower) {
      const size = new Vector3(1.4, 1.4, 1.4)
      out.lotusFlowers.push(placed(x, y, top, yaw(x + y), size, COLOUR.lotus[flower]))
    }
  }
  for (const { center, height, angle } of flora.reeds) {
    const [x, y] = center
    const scale = new Vector3(1, 1, height + 0.35)
    // Rooted on the bed, so the clump stands out of the water by about its height.
    out.reeds.push(placed(x, y, WATER_LEVEL - 0.35, yaw(angle), scale, pick(COLOUR.reeds, center)))
  }
  return out
}
