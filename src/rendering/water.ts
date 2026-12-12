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
import { CHROMA } from '../chroma/gamut.ts'
import { mirror, tuning } from './specular.ts'
import { TUNING } from './tuning.ts'

/**
 * Canal water for the v2 optics. Almost all of its look is reflection:
 * the body colour is the dark green-grey of a silty canal seen from above, and
 * brightness comes from the sky (full strength, see specular.ts) and from SSR
 * of the banks and towers. Fresnel at water's ior (F0 ≈ 0.02) does the rest:
 * looking down you see into the water, looking across it you see the sky.
 */

// Deep canal water seen from above (chroma/environs.ts water.body); ior and gloss in rendering.json water.

/**
 * Wind ripples as a sum of travelling sine waves, given as world-space slopes.
 * Lengths in metres, speeds in m/s from deep-water dispersion (c = √(gλ/2π)),
 * so longer waves outrun shorter ones as on real water. Steepness is slope
 * amplitude (k·a): small, as a sheltered canal is nearly flat, but steep enough that
 * facets tip toward the camera and catch the blue sky overhead, not only the
 * hazy horizon a flat mirror would show.
 */
// The waves themselves are rendering.json water.waves.
const GRAVITY = 9.81

export const RIPPLE = {
  /** scales every wave's steepness; 0 is a mirror */
  strength: uniform(TUNING.water.ripple),
}
tuning.ripple = RIPPLE

function slope(): Node<'vec2'> {
  const p = positionWorld.xz
  let total: Node<'vec2'> = vec2(0, 0)
  for (const { heading, length, steepness } of TUNING.water.waves) {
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
  const [full, none] = TUNING.water.fade
  const near = smoothstep(float(none), float(full), positionWorld.distance(cameraPosition))
  return total.mul(near).mul(RIPPLE.strength)
}

export function water(): MeshPhysicalNodeMaterial {
  const material = mirror(
    new MeshPhysicalNodeMaterial({
      color: new Color(CHROMA.water.body),
      roughness: TUNING.water.roughness,
      metalness: 0,
      ior: TUNING.water.ior,
    }),
  )
  const s = slope()
  // Tilt the true normal rather than world up, so the torus's bend is kept.
  const tilted = normalWorld.sub(vec3(s.x, 0, s.y)).normalize()
  material.normalNode = tilted.transformDirection(cameraViewMatrix)
  return material
}
