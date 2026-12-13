// A flat picture that faces the viewer wherever the world bends it. A plane turned to the camera
// on the flat street would, carried up round the cylinder, lie edge-on overhead; so the picture's
// axes are taken in drawn space (the camera's own right and up, tilted by `bank`) and carried back
// to the flat street through the bend's local linear map, measured by finite differences.
import { Matrix3, Matrix4, Vector3 } from 'three'
import type { Camera } from 'three'
import { bend, torus } from '../physics/index.ts'

const DELTA = 0.5 // m: the finite-difference step, small beside a bird, large beside float error
// The street group is turned −90° about x (street z up → world y up); its inverse turns back.
const toStreet = new Matrix4().makeRotationX(Math.PI / 2)

const [o, probe, drawn] = [new Vector3(), new Vector3(), new Vector3()]
const jacobian = new Matrix3()
const inverse = new Matrix3()
const [right, up, normal, flight] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]

/** Where a world point is drawn, from the viewer at `eye`: the same sum as curvature.ts's shader. */
function draw(out: Vector3, w: Vector3, eye: Vector3): Vector3 {
  const cell = torus.cell
  if (!cell) return out.copy(w)
  const [ax, az] = [Math.cos(cell.angle), -Math.sin(cell.angle)]
  const [dx, dz] = [w.x - eye.x, w.z - eye.z]
  const [along, across, height] = bend([dx * ax + dz * az, -dx * az + dz * ax, w.y])
  return out.set(eye.x + ax * along - az * across, height, eye.z + az * along + ax * across)
}

/** Columns: how a step east, up and south on the flat street moves the drawn point. */
function localMap(w: Vector3, eye: Vector3): Matrix3 {
  draw(o, w, eye)
  const columns = [0, 1, 2].map((k) => {
    probe.copy(w).setComponent(k, w.getComponent(k) + DELTA)
    return draw(drawn, probe, eye).sub(o).divideScalar(DELTA).clone()
  })
  return jacobian.set(
    columns[0].x,
    columns[1].x,
    columns[2].x,
    columns[0].y,
    columns[1].y,
    columns[2].y,
    columns[0].z,
    columns[1].z,
    columns[2].z,
  )
}

/**
 * Writes into `out` the matrix, in the street group's frame, of a unit plane at street point
 * `at` facing `camera`, `width` × `height` metres, turned over so the bird in it faces the way it flies along
 * `heading` (street frame), and tilted by `bank` of its climb. Returns which way it crosses the
 * screen: +1 rightward.
 */
export function billboard(
  out: Matrix4,
  camera: Camera,
  at: [number, number, number],
  heading: [number, number, number],
  size: { width: number; height: number; bank: number; facesLeft: boolean },
): number {
  const world = new Vector3(at[0], at[2], -at[1])
  const map = localMap(world, camera.position)
  inverse.copy(map).invert()
  right.setFromMatrixColumn(camera.matrixWorld, 0)
  up.setFromMatrixColumn(camera.matrixWorld, 1)
  // Which way, and how steeply, the bird crosses the screen.
  flight.set(heading[0], heading[2], -heading[1]).applyMatrix3(map)
  const across = flight.dot(right)
  const climb = Math.atan2(flight.dot(up), Math.abs(across) + 1e-6)
  const way = across >= 0 ? 1 : -1
  const tilt = size.bank * climb * way
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)]
  const r = right.clone().multiplyScalar(c).addScaledVector(up, s)
  const u = up.clone().multiplyScalar(c).addScaledVector(right, -s)
  // A picture of a bird facing left, flying right, is turned over.
  const flip = way > 0 === size.facesLeft ? -1 : 1
  r.applyMatrix3(inverse).multiplyScalar(size.width * flip)
  u.applyMatrix3(inverse).multiplyScalar(size.height)
  normal.crossVectors(r, u).normalize()
  out.makeBasis(r, u, normal).setPosition(world)
  out.premultiply(toStreet)
  return way
}
