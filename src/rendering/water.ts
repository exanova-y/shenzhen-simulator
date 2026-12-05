import { Color } from 'three'
import { MeshPhysicalNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import {
  cameraPosition,
  cameraViewMatrix,
  float,
  normalWorld,
  positionWorld,
  smoothstep,
  time,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { mirror, tuning } from './specular.ts'

/**
 * Canal water for the photoreal optics. Almost all of its look is reflection:
 * the body colour is the dark green-grey of a silty canal seen from above, and
 * brightness comes from the sky (full strength, see specular.ts) and from SSR
 * of the banks and towers. Fresnel at water's ior (F0 ≈ 0.02) does the rest:
 * looking down you see into the water, looking across it you see the sky.
 */

// Deep canal water seen from above.
const BODY = '#0b1210'
const IOR = 1.333

/**
 * Wind ripples as a sum of travelling sine waves, given as world-space slopes.
 * Lengths in metres, speeds in m/s from deep-water dispersion (c = √(gλ/2π)),
 * so longer waves outrun shorter ones as on real water. Steepness is slope
 * amplitude (k·a): small, as a sheltered canal is nearly flat, but steep enough that
 * facets tip toward the camera and catch the blue sky overhead, not only the
 * hazy horizon a flat mirror would show.
 */
const WAVES: { heading: number; length: number; steepness: number }[] = [
  { heading: 0.3, length: 3.1, steepness: 0.08 },
  { heading: 1.4, length: 1.7, steepness: 0.065 },
  { heading: -0.7, length: 0.9, steepness: 0.055 },
  { heading: 2.5, length: 0.45, steepness: 0.05 },
]
const GRAVITY = 9.81

export const RIPPLE = {
  /** scales every wave's steepness; 0 is a mirror */
  strength: uniform(1),
}
tuning.ripple = RIPPLE

function slope(): Node<'vec2'> {
  const p = positionWorld.xz
  let total: Node<'vec2'> = vec2(0, 0)
  for (const { heading, length, steepness } of WAVES) {
    const k = (2 * Math.PI) / length
    const speed = Math.sqrt((GRAVITY * length) / (2 * Math.PI))
    const d = vec2(Math.cos(heading), Math.sin(heading))
    const phase = p
      .dot(d)
      .mul(k)
      .sub(time.mul(k * speed))
    total = total.add(d.mul(phase.cos().mul(steepness)))
  }
  // Ripples finer than a pixel alias into sparkle far off; fade them with distance.
  const near = smoothstep(float(120), float(15), positionWorld.distance(cameraPosition))
  return total.mul(near).mul(RIPPLE.strength)
}

export function water(): MeshPhysicalNodeMaterial {
  const material = mirror(
    new MeshPhysicalNodeMaterial({
      color: new Color(BODY),
      roughness: 0.03,
      metalness: 0,
      ior: IOR,
    }),
  )
  const s = slope()
  // Tilt the true normal rather than world up, so the torus's bend is kept.
  const tilted = normalWorld.sub(vec3(s.x, 0, s.y)).normalize()
  material.normalNode = tilted.transformDirection(cameraViewMatrix)
  return material
}
