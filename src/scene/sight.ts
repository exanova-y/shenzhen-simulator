import { Vector3 } from 'three'
import type { Camera } from 'three'
import { type Sight, type Vector } from '../physics/index.ts'

const scratch = new Vector3()

/** Three.js axes (x east, y up, z south) to street axes (east, north, up). */
export const toStreet = ({ x, y, z }: Vector3): Vector => [x, -z, y]

/** The camera's eye and the line through the crosshair, in street axes. */
export function sightOf(camera: Camera): Sight {
  return { eye: toStreet(camera.position), look: toStreet(camera.getWorldDirection(scratch)) }
}
