import { BackSide, Color, Mesh, SphereGeometry } from 'three'
import {
  float,
  max,
  mix,
  normalize,
  positionLocal,
  pow,
  smoothstep,
  uniform,
  vec3,
} from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import { SKY, SKY_GRADIENT } from '../chroma/gamut.ts'
import { TUNING } from './tuning.ts'

/**
 * The v2 sky, painted in SKY_GRADIENT (chroma/palette.ts), horizon to zenith; greyed
 * by cloud cover. Photographic skies
 * (SkyMesh) went white under the grade's exposure; this dome writes no depth,
 * and chain.ts shows the pixels it alone covers as painted, past the grade,
 * tone map and palette. The HDRI still lights the street; this is only what is seen.
 */
export interface Firmament {
  mesh: Mesh
  /** 0 clear … 1 overcast, eased by the caller */
  coverage: ReturnType<typeof uniform<number>>
  /** multiplies the painted colours; past the grade, so exposure never reaches the sky */
  brightness: ReturnType<typeof uniform<number>>
}

// Painted sRGB in, linear out: three's Color converts on construction.
const linear = (hex: string) => vec3(...new Color(hex).toArray())

/** Blends [colour, up] stops: each colour takes over from the one before between their two ups. */
const ramp = (t: Node, stops: [string, number][]) =>
  stops
    .slice(1)
    .reduce(
      (below, [hex, at], i) => mix(below, linear(hex), smoothstep(stops[i][1], at, t)),
      linear(stops[0][0]),
    )

export function firmament(radius: number): Firmament {
  const coverage = uniform(0)
  const brightness = uniform(1)
  const d = normalize(positionLocal)
  // Same low exponent as the ink sky: a thin warm band, most of the dome the overhead colour.
  const up = pow(max(d.y, float(0)), float(TUNING.firmament.exponent))
  // The stops are SKY_GRADIENT (chroma/palette.ts).
  const clear = ramp(up, SKY_GRADIENT)
  const color = mix(clear, linear(SKY.overcast), coverage.mul(TUNING.firmament.overcast))
  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false })
  material.colorNode = color.mul(brightness)
  const mesh = new Mesh(new SphereGeometry(radius, 32, 16), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  mesh.userData.backdrop = true
  return { mesh, coverage, brightness }
}
