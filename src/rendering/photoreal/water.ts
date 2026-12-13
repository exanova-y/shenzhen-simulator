import { Color } from 'three'
import { MeshPhysicalNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cameraViewMatrix,
  float,
  modelWorldMatrix,
  normalWorldGeometry,
  normalView,
  positionLocal,
  positionViewDirection,
  reflectVector,
  positionWorld,
  smoothstep,
  texture,
  time,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { CHROMA } from '../../chroma/gamut.ts'
import { skyRadiance } from './firmament.ts'
import { REFLECTANCE, tuning } from './specular.ts'
import { TUNING } from '../tuning.ts'
import { displacementFade, waveMaps } from '../waveMaps.ts'

/**
 * Canal water for the v2 optics. The body is one flat colour over the bed,
 * as see-through as rendering.json water.opacity says, and the rest of its
 * look is reflection, from the painted dome (firmament.ts) and from SSR
 * of the banks and towers. Fresnel at water's ior (F0 ≈ 0.02) does the rest:
 * looking down you see into the water, looking across it you see the sky.
 */

// The body's colour is chroma/environs.ts water.body; opacity, ior and gloss in rendering.json water.

export const RIPPLE = {
  /** scales every wave's steepness; 0 is a mirror */
  strength: uniform(TUNING.water.ripple),
}
tuning.ripple = RIPPLE

function wave({ map, span, velocity }: (typeof waveMaps)[number], xz: Node<'vec2'>) {
  const uv = xz.sub(vec2(...velocity).mul(time)).div(span)
  return texture(map, uv)
}

function displacement() {
  // Sample in world XZ (street east, −north) before displacing along local Z.
  // positionWorld would depend on the displaced vertex we are computing here.
  const base = modelWorldMatrix.mul(positionLocal).xyz.toVar()
  const weight = attribute('waveWeight', 'float')
  let height: Node<'float'> = float(0)
  // Only the broad bands can move the mesh without aliasing. There are no
  // screen derivatives at vertices, so request the full-resolution level.
  for (const band of waveMaps.slice(0, 2)) {
    const elevation = wave(band, base.xz).level(float(0)).r.mul(2).sub(1).mul(band.height)
    height = height.add(elevation)
  }
  const near = smoothstep(...displacementFade, base.distance(cameraPosition)).oneMinus()
  return positionLocal.add(vec3(0, 0, height.mul(weight).mul(near).mul(RIPPLE.strength)))
}

function slope(): Node<'vec2'> {
  let total: Node<'vec2'> = vec2(0, 0)
  // Let fragment derivatives select the mip for each band independently.
  for (const band of waveMaps) {
    total = total.add(wave(band, positionWorld.xz).gb.mul(2).sub(1).mul(band.slope))
  }
  // Ripples finer than a pixel alias into sparkle far off; fade them with distance.
  const [full, none] = TUNING.water.fade
  const near = smoothstep(
    float(full),
    float(none),
    positionWorld.distance(cameraPosition),
  ).oneMinus()
  return total.mul(near).mul(RIPPLE.strength)
}

export function water(): MeshPhysicalNodeMaterial {
  const material = new MeshPhysicalNodeMaterial({
    name: 'Canal water',
    transparent: true,
    opacity: TUNING.water.opacity,
    color: new Color(CHROMA.water.body),
    roughness: TUNING.water.roughness,
    metalness: 0,
    ior: TUNING.water.ior,
  })
  material.positionNode = displacement()
  const s = slope()
  // Tilt the true normal rather than world up, so the torus's bend is kept.
  const tilted = normalWorldGeometry.sub(vec3(s.x, 0, s.y)).normalize()
  material.normalNode = tilted.transformDirection(cameraViewMatrix)
  // The painted dome writes no depth. Supply its reflection where screen
  // rays miss, with the same cloud cover and gradient as the visible sky.
  const f0 = ((material.ior - 1) / (material.ior + 1)) ** 2
  const grazing = normalView.dot(positionViewDirection).saturate().oneMinus()
  const fresnel = grazing
    .pow(5)
    .mul(1 - f0)
    .add(f0)
  // The existing sky control uses 6 for the visible dome at full strength.
  material.emissiveNode = skyRadiance(reflectVector).mul(fresnel).mul(REFLECTANCE.sky.div(6))
  return material
}
