// Shared frame for anything mounted on a shop bay. No React.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Bay } from '../street/storefronts.ts'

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

const ONE = new Vector3(1, 1, 1)
const UNTURNED = new Quaternion()

/** Takes the bay's local frame to the street. */
export function frame(bay: Bay): Matrix4 {
  return new Matrix4().compose(new Vector3(bay.center[0], bay.center[1], 0), orientation(bay), ONE)
}

type Triple = [number, number, number]

/** Where a unit cube goes to become a box of `size` centred at `position` in a bay's frame. */
export function box(bayFrame: Matrix4, position: Triple, size: Triple): Matrix4 {
  const local = new Matrix4().compose(new Vector3(...position), UNTURNED, new Vector3(...size))
  return bayFrame.clone().multiply(local)
}
