// What the crosshair rests on, on the O'Neill cylinder, and which way that surface faces. No rendering.
import { CURVATURE, unbend, type Triple } from './bend.ts'

const STRIDE = 1 // m along the sightline between tests; thinner than any building
const REFINE = 12 // halvings of the last stride: to a quarter of a millimetre
// Metres. A hit within this of the top there is on the top (roof or ground), not a wall.
const ON_TOP = 0.05
// Points round a wall hit, and how far out, probed for open air to find which way the wall faces.
const PROBES = 16
const PROBE = 0.4

/** A hit, on the flat street: metres along and across the mall from the viewer, and up. */
export interface Hit {
  along: number
  across: number
  height: number
  /** unit, (along, across, up): straight up on a roof or the ground, level off a wall */
  normal: Triple
}

/**
 * What the crosshair rests on. `ray` is the sightline's unit direction as drawn, (along, across,
 * up), from an eye `eye` metres up; `top(along, across)` is the highest surface there, roof or
 * paving, with the wrap applied. Each step down the ray is unbent and tested against it, so a
 * tower in the way is what is hit, not the ground behind it. Null on a Stanford torus, or if it
 * meets nothing before the far side (a chord is at most 2R).
 */
export function sight(eye: number, ray: Triple, top: (along: number, across: number) => number) {
  if (CURVATURE.along > 0) return null
  const at = (t: number) => unbend([ray[0] * t, ray[1] * t, eye + ray[2] * t])!
  const inside = (t: number) => {
    const [along, across, height] = at(t)
    return height <= top(along, across)
  }
  const reach = 2 * CURVATURE.across + 50
  let t = STRIDE
  while (t < reach && !inside(t)) t += STRIDE
  if (t >= reach) return null
  let [out, inn] = [t - STRIDE, t]
  for (let i = 0; i < REFINE; i++) {
    const mid = (out + inn) / 2
    if (inside(mid)) inn = mid
    else out = mid
  }
  const [along, across, height] = at(inn)
  const hit: Hit = { along, across, height, normal: [0, 0, 1] }
  if (top(along, across) - height < ON_TOP) return hit
  // Into the side of something: the wall faces the open air round it.
  let [a, c] = [0, 0]
  for (let i = 0; i < PROBES; i++) {
    const turn = (2 * Math.PI * i) / PROBES
    const [da, dc] = [Math.cos(turn), Math.sin(turn)]
    if (top(along + PROBE * da, across + PROBE * dc) < height) [a, c] = [a + da, c + dc]
  }
  // A crack too thin to probe: face back along the sightline, unrolled.
  if (Math.hypot(a, c) < 1e-6) [a, c] = [-ray[0], -ray[1]]
  const length = Math.hypot(a, c) || 1
  hit.normal = [a / length, c / length, 0]
  return hit
}
