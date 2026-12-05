// Placing the plants of one species as instances, by level of detail. No React.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { seeded } from '../street/polygon.ts'
import type { Plant, Species } from '../street/species.ts'
import { FLORA } from './flora.ts'

/**
 * Level of detail: 0 is one plain ball per crown, 1 adds texture and accents,
 * 2 is the full model. 'auto' picks by distance from the camera.
 */
export type Detail = 'auto' | 0 | 1 | 2
/** Camera distances, in metres, beyond which 'auto' drops to level 1 and then 0. */
export const DETAIL_RANGE = [80, 240]
/**
 * The same on a torus, where nothing past the horizon (physics/horizon.ts) is
 * drawn: closer in, so that all three levels are in use inside it, and the
 * models, which are most of the triangles, are fewer.
 */
export const DETAIL_RANGE_TORUS = [60, 150]

export type Level = 0 | 1 | 2

const UP = new Vector3(0, 0, 1)
const UPRIGHT = new Matrix4().makeRotationX(Math.PI / 2)

/** Takes the unit frame (z up, the plant 1 tall) to where the plant stands. */
export function footing({ position, turn, height }: Plant): Matrix4 {
  return new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromAxisAngle(UP, turn),
    new Vector3(height, height, height),
  )
}

/** The simple tree in the unit frame: a unit cylinder as trunk, a unit ball as crown. */
export function shape(species: Species): { trunk: Matrix4; crown: Matrix4 } {
  const { trunk, spread } = FLORA[species]
  const crownHeight = (1 - trunk) / 2
  return {
    // Cylinders are built along y; the unit frame's up axis is z.
    trunk: new Matrix4()
      .makeTranslation(0, 0, trunk / 2)
      .multiply(UPRIGHT)
      .multiply(new Matrix4().makeScale(1, trunk, 1)),
    crown: new Matrix4()
      .makeTranslation(0, 0, trunk + crownHeight)
      .multiply(new Matrix4().makeScale(spread, spread, crownHeight)),
  }
}

/** Blossoms or fruit on the crown's surface, the same every load. */
export function accents(species: Species): Matrix4[] {
  const { accent, trunk, spread } = FLORA[species]
  if (!accent) return []
  const random = seeded(species.length * 31)
  const crownHeight = (1 - trunk) / 2
  const size = new Matrix4().makeScale(accent.size, accent.size, accent.size)
  return Array.from({ length: accent.count }, () => {
    const around = random() * Math.PI * 2
    const up = (random() - 0.35) * 1.2
    // The models' crowns are slimmer than the simple ball, so sit accents inside it.
    const reach = spread * 0.7 * Math.cos(up)
    return new Matrix4()
      .makeTranslation(
        reach * Math.cos(around),
        reach * Math.sin(around),
        trunk + crownHeight * (1 + Math.sin(up)),
      )
      .multiply(size)
  })
}

/**
 * Which level a plant is drawn at, `distance` metres from the camera; `range`
 * is where 'auto' drops to level 1 and then 0.
 */
export function level(detail: Detail, distance: number, modelled: boolean, range: number[]): Level {
  const wanted = detail !== 'auto' ? detail : distance < range[0] ? 2 : distance < range[1] ? 1 : 0
  // Until its file has downloaded, a model is stood in for by the shape.
  return wanted === 2 && !modelled ? 1 : wanted
}

/** Makes the batch draw exactly these copies. */
export function fill(batch: InstancedMesh | null, matrices: Matrix4[]) {
  if (!batch) return
  matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix))
  batch.count = matrices.length
  batch.instanceMatrix.needsUpdate = true
  // Culling tests a sphere round the copies drawn; cleared, it is measured again.
  batch.boundingSphere = null
}
