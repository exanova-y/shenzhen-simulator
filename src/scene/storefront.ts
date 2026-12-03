// Shared frame for anything mounted on a shop bay. No React.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Bay } from '../street/frontage.ts'

// Metres. Local frame of a bay: x along the wall, y up, z out of the building.
export const GLASS_HEIGHT = 3.2
export const SIGN_HEIGHT = 1.1
export const CANOPY_DEPTH = 1.4
export const PIER = 0.5 // solid wall left between neighbouring shop windows

/** Rotation that maps the bay's local frame onto the street frame. */
export function orientation({ along, normal }: Bay): Quaternion {
  const basis = new Matrix4().makeBasis(
    new Vector3(along[0], along[1], 0),
    new Vector3(0, 0, 1),
    new Vector3(normal[0], normal[1], 0),
  )
  return new Quaternion().setFromRotationMatrix(basis)
}
