// The e-moped's parts in street metres, facing +x, tyres touching z = 0; drawn by Moped.tsx.
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const AXLE = 0.62 // metres either side of the middle; a 1.24 m wheelbase
const TYRE = 0.25 // radius: a 10-inch rim with a fat tyre, about 0.5 m across

/** Where the rider's seat-bones rest, in moped metres: the top of the saddle's front half. */
export const SADDLE = { x: -0.24, z: 0.82 }

/** Extras a commuter bolts on; chosen per rider so the stream is not a row of clones. */
export type Kit = 'bare' | 'crate' | 'apron'

type Point = [number, number]

/** A side profile (x forward, z up) given thickness across y, edges rounded by the bevel. */
function profile(points: Point[], width: number, bevel = 0.03) {
  const shape = new Shape(points.map(([x, z]) => new Vector2(x, z)))
  return new ExtrudeGeometry(shape, {
    depth: width - 2 * bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  })
    .translate(0, 0, -(width - 2 * bevel) / 2)
    .rotateX(Math.PI / 2)
}

// One welded geometry per paint, shared by every moped: a dozen parts each
// drawn alone would cost a dozen draw calls a moped, times the whole fleet.
function weld(parts: BufferGeometry[]) {
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
}

// Step-through body: the leg shield rising to the headset, then the low floorboard and the tail
// under the saddle. Both outlines keep clear of the tyres.
const SHIELD = profile(
  [
    [0.32, 0.24],
    [0.38, 0.52],
    [0.48, 0.8],
    [0.52, 1.0],
    [0.44, 1.04],
    [0.36, 0.96],
    [0.28, 0.52],
    [0.2, 0.3],
    [0.16, 0.24],
  ],
  0.52,
)
// Narrower than the shield, so the knees have somewhere to go.
const TAIL = profile(
  [
    [0.24, 0.24],
    [0.24, 0.36],
    [-0.18, 0.36],
    [-0.22, 0.6],
    [-0.3, 0.7],
    [-0.86, 0.72],
    [-0.94, 0.62],
    [-0.8, 0.55],
    [-0.36, 0.52],
    [-0.3, 0.24],
  ],
  0.36,
)

// Torus arcs start on +x and run anticlockwise; stood in the xz plane and turned back a little,
// this one hoods the front tyre from just ahead of the top to over its rear.
const GUARD = new TorusGeometry(TYRE + 0.05, 0.035, 6, 12, 2)
  .rotateX(Math.PI / 2)
  .rotateY(-0.35)
  .scale(1, 2.2, 1)
  .translate(AXLE, 0, TYRE)

export const BODY = weld([
  SHIELD,
  TAIL,
  GUARD,
  // the cowl over the bars that carries the headlight
  new BoxGeometry(0.24, 0.34, 0.1).translate(0.4, 0, 1.1),
])

const tyre = (x: number) => new CylinderGeometry(TYRE, TYRE, 0.1, 20).translate(x, 0, TYRE)
const grip = (y: number) => new CylinderGeometry(0.026, 0.026, 0.12, 8).translate(0.3, y, 1.13)
// A round mirror on edge to the road, seen from the side as a sliver and from behind as a disc.
const mirror = (y: number) =>
  new CylinderGeometry(0.06, 0.06, 0.02, 12)
    .rotateZ(Math.PI / 2)
    .scale(1, 1.3, 1)
    .translate(0.3, y * 1.12, 1.36)

export const BLACK = weld([
  tyre(-AXLE),
  tyre(AXLE),
  // padded saddle: a capsule laid along x and squashed into a cushion
  new CapsuleGeometry(0.06, 0.56, 4, 10)
    .rotateZ(Math.PI / 2)
    .scale(1, 2.4, 1)
    .translate(-0.52, 0, 0.8),
  // rubber mat on the floorboard
  new BoxGeometry(0.38, 0.3, 0.02).translate(0.02, 0, 0.4),
  grip(-0.28),
  grip(0.28),
  mirror(-0.27),
  mirror(0.27),
])

const stalk = (y: number) =>
  new CylinderGeometry(0.01, 0.01, 0.24, 6)
    .rotateX(Math.PI / 2 - y * 0.7)
    .translate(0.3, y * 1.06, 1.24)
// Fork rake: from the front axle up and back to the headset.
const RAKE = Math.atan2(0.15, 0.77)
const leg = (y: number) =>
  new CylinderGeometry(0.028, 0.028, 0.8, 8)
    .rotateX(Math.PI / 2)
    .rotateY(-RAKE)
    .translate(AXLE - 0.075, y, 0.635)

export const BRIGHT = weld([
  // hub motor in the rear wheel, plain hub in the front
  new CylinderGeometry(0.13, 0.13, 0.12, 14).translate(-AXLE, 0, TYRE),
  new CylinderGeometry(0.08, 0.08, 0.12, 12).translate(AXLE, 0, TYRE),
  leg(-0.07),
  leg(0.07),
  new CylinderGeometry(0.018, 0.018, 0.5, 8).translate(0.3, 0, 1.13),
  stalk(-0.27),
  stalk(0.27),
])

export const HEADLIGHT = new CylinderGeometry(0.07, 0.07, 0.04, 14)
  .rotateZ(Math.PI / 2)
  .translate(0.53, 0, 1.1)
export const TAILLIGHT = new BoxGeometry(0.04, 0.22, 0.06).translate(-0.95, 0, 0.67)
export const CRATE_BOX = new BoxGeometry(0.32, 0.4, 0.3).translate(-0.86, 0, 0.92)
// 挡风被, the quilted wind apron: hung from the bars over the shield, tucked across the lap.
export const APRON = profile(
  [
    [0.34, 1.1],
    [0.4, 0.98],
    [0.26, 0.5],
    [0.2, 0.36],
    [0.12, 0.42],
    [0.0, 0.88],
    [-0.14, 0.96],
    [-0.16, 1.04],
    [0.0, 1.06],
  ],
  0.62,
  0.04,
)
