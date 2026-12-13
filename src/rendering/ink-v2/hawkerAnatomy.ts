// The hawkers' bodies: shapes, arm poses, haircuts, and every part of one figure as a list.
// Shared by the vendor sampan's crew (vendorFigures.tsx) and the stall boats (StallSampans.tsx).
import { BoxGeometry, CylinderGeometry, IcosahedronGeometry } from 'three'
import type { Cut, Pose } from '../../street/vendors.ts'
import { EYE_GAP, FACE, HEAD } from '../../scene/figure.ts'

// Cylinders are built along y; the scene's up axis is z.
export const UPRIGHT = Math.PI / 2
export const SIDES = [-1, 1]
// Shared by every hawker: one upload of each shape however many wear it.
export const SHAPES = {
  ball: new IcosahedronGeometry(1, 2),
  cube: new BoxGeometry(1, 1, 1),
  torso: new CylinderGeometry(0.24, 0.33, 0.56, 12),
  limb: new CylinderGeometry(0.075, 0.085, 1, 8),
}
export type Shape = keyof typeof SHAPES

export type Vec = [number, number, number]
export interface Arm {
  at: Vec
  turn: Vec
  length: number
  hand: Vec
}
// Down by the side, a little out from the hip.
const hanging = (side: number): Arm => ({
  at: [0, side * 0.33, 0.55],
  turn: [UPRIGHT + side * 0.25, 0, 0],
  length: 0.36,
  hand: [0, side * 0.39, 0.36],
})
// The right arm (−y) held straight out in front, level, as Jensen holds his card.
const held: Arm = {
  at: [0.17, -0.31, 0.66],
  turn: [0, 0, UPRIGHT],
  length: 0.36,
  hand: [0.37, -0.31, 0.66],
}
/** Only two poses: a ware held out level, or both arms at the sides. */
export const ARMS: Record<Pose, (side: number) => Arm> = {
  idle: hanging,
  offer: (side) => (side < 0 ? held : hanging(side)),
}
/** Where a held ware goes, figure metres, and how big it is drawn. */
export const GRIP = { at: [0.47, -0.31, 0.74] as Vec, scale: 0.6 }

/** Hair over the ball head: [centre, radii] per lump; a cap is cloth, the rest is hair. */
export const CUTS: Record<Cut, [Vec, Vec][]> = {
  crop: [
    [
      [-0.05, 0, 1.25],
      [0.37, 0.435, 0.34],
    ],
  ],
  bun: [
    [
      [-0.05, 0, 1.25],
      [0.37, 0.435, 0.34],
    ],
    [
      [-0.3, 0, 1.5],
      [0.14, 0.14, 0.14],
    ],
  ],
  bob: [
    [
      [-0.08, 0, 1.17],
      [0.37, 0.46, 0.41],
    ],
  ],
  cap: [
    [
      [-0.03, 0, 1.3],
      [0.38, 0.44, 0.3],
    ],
    [
      [0.36, 0, 1.36],
      [0.2, 0.2, 0.025],
    ],
  ],
  shaved: [],
}

/** One piece of a figure: a shape, where it sits (figure metres) and what colour. */
export interface Part {
  shape: Shape
  at: Vec
  turn?: Vec
  scale: Vec
  color: string
}

/** How a hawker looks, in colours already resolved. */
export interface Look {
  pose: Pose
  cut: Cut
  skin: string
  hair: string
  top: string
  bottom: string
  apron?: string
  eyes: string
  ink: string
}

const uniform = (s: number): Vec => [s, s, s]

/** Every part of one hawker, facing +x, feet at the origin: the same figure as vendorFigures.tsx draws. */
export function parts(look: Look): Part[] {
  const list: Part[] = []
  for (const side of SIDES) {
    const arm = ARMS[look.pose](side)
    list.push(
      { shape: 'cube', at: [0, side * 0.13, 0.17], scale: uniform(0.2), color: look.bottom },
      { shape: 'limb', at: arm.at, turn: arm.turn, scale: [1, arm.length, 1], color: look.top },
      { shape: 'ball', at: arm.hand, scale: uniform(0.085), color: look.skin },
      {
        shape: 'ball',
        at: [FACE.x, side * EYE_GAP, FACE.z],
        scale: [0.05, 0.1, 0.11],
        color: look.eyes,
      },
    )
  }
  list.push(
    { shape: 'torso', at: [0, 0, 0.53], turn: [UPRIGHT, 0, 0], scale: uniform(1), color: look.top },
    { shape: 'ball', at: [0, 0, HEAD.height], scale: HEAD.radii, color: look.skin },
    { shape: 'cube', at: [0.35, 0, 0.98], scale: [0.02, 0.12, 0.02], color: look.ink },
  )
  if (look.apron)
    list.push({
      shape: 'cube',
      at: [0.28, 0, 0.45],
      turn: [0, -0.16, 0],
      scale: [0.03, 0.38, 0.42],
      color: look.apron,
    })
  for (const [at, radii] of CUTS[look.cut])
    list.push({ shape: 'ball', at, scale: radii, color: look.hair })
  return list
}
