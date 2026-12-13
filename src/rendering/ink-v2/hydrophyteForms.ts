// Unit shapes for the flooded street's water plants (AquaticFlora.tsx), each instanced
// hundreds of times: a Victoria pad and its lip, a lotus leaf, petals, a reed clump.
// All stand on z = 0 with z up; each instance's matrix scales them to size.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { seeded } from '../../street/polygon.ts'

const SEGMENTS = 32 // round the pad and leaf: enough that the ink outline reads as a circle
const NOTCH = 0.12 // radians of the Victoria pad's rim left open, the slit to its middle
const LIP = 0.94 // where the pad's flat face ends and the lip rises, as a share of its radius

function built(position: number[], uv?: number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  if (uv) geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

/**
 * A disc of radius 1, `depth(r)` high at radius r, notched by `gap` radians. Its UVs
 * are plan coordinates, so the venation's middle sits at the leaf's middle.
 */
function disc(depth: (r: number) => number, gap: number, rings: number[]): BufferGeometry {
  const position: number[] = []
  const uv: number[] = []
  const at = (r: number, a: number) => {
    const [x, y] = [r * Math.cos(a), r * Math.sin(a)]
    position.push(x, y, depth(r))
    uv.push(0.5 + x / 2, 0.5 + y / 2)
  }
  for (let s = 0; s < SEGMENTS; s++) {
    const [a0, a1] = [s, s + 1].map((k) => gap / 2 + ((Math.PI * 2 - gap) * k) / SEGMENTS)
    for (let k = 0; k + 1 < rings.length; k++) {
      const [r0, r1] = [rings[k], rings[k + 1]]
      for (const [r, a] of [
        [r0, a0],
        [r1, a0],
        [r1, a1],
        [r0, a0],
        [r1, a1],
        [r0, a1],
      ])
        at(r, a)
    }
  }
  return built(position, uv)
}

/** The Victoria pad's flat face, out to the foot of its lip; radius 1, at z = 0. */
export function padLamina(): BufferGeometry {
  return disc(() => 0, NOTCH, [0, 0.35, 0.7, LIP])
}

/** The lip round the pad: up from the face to height 1, across, and down the outside. */
export function padRim(): BufferGeometry {
  const profile = [
    [LIP, 0],
    [LIP + 0.025, 1],
    [1, 1],
    [1, 0],
  ]
  const position: number[] = []
  for (let s = 0; s < SEGMENTS; s++) {
    const [a0, a1] = [s, s + 1].map((k) => NOTCH / 2 + ((Math.PI * 2 - NOTCH) * k) / SEGMENTS)
    for (let k = 0; k + 1 < profile.length; k++) {
      const [[r0, z0], [r1, z1]] = [profile[k], profile[k + 1]]
      const p = (r: number, a: number, z: number) => [r * Math.cos(a), r * Math.sin(a), z]
      position.push(...p(r0, a0, z0), ...p(r1, a0, z1), ...p(r1, a1, z1))
      position.push(...p(r0, a0, z0), ...p(r1, a1, z1), ...p(r0, a1, z0))
    }
  }
  return built(position)
}

/** A lotus leaf: radius 1, a bowl whose edge stands 1 above its middle (scaled per leaf). */
export function lotusLamina(): BufferGeometry {
  return disc((r) => r * r, 0, [0, 0.25, 0.5, 0.75, 1])
}

interface Whorl {
  count: number
  /** radians up from level */
  tilt: number
  length: number
  width: number
}

/** A flower of pointed petals in whorls round its middle, each a flat diamond. */
export function corolla(whorls: Whorl[]): BufferGeometry {
  const position: number[] = []
  whorls.forEach(({ count, tilt, length, width }, w) => {
    for (let k = 0; k < count; k++) {
      const a = ((k + (w % 2) / 2) / count) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      // Out along the petal (tilted up), and across it, level.
      const out = (d: number) => [
        d * Math.cos(tilt) * c,
        d * Math.cos(tilt) * s,
        d * Math.sin(tilt),
      ]
      const side = (d: number, e: number) => {
        const [x, y, z] = out(d)
        return [x - s * e, y + c * e, z]
      }
      const [base, tip] = [out(0.02), out(length)]
      const [left, right] = [side(length * 0.45, width / 2), side(length * 0.45, -width / 2)]
      position.push(...base, ...right, ...tip, ...base, ...tip, ...left)
    }
  })
  return built(position)
}

/** Victoria flower: many broad petals, the outer ones lying open on the water. */
export const victoriaCorolla = () =>
  corolla([
    { count: 10, tilt: 0.25, length: 0.16, width: 0.07 },
    { count: 10, tilt: 0.6, length: 0.13, width: 0.06 },
    { count: 8, tilt: 1.05, length: 0.09, width: 0.05 },
  ])

/** Lotus flower: fewer, longer petals, cupped up round the seed pod. */
export const lotusCorolla = () =>
  corolla([
    { count: 8, tilt: 0.75, length: 0.13, width: 0.07 },
    { count: 8, tilt: 1.15, length: 0.11, width: 0.06 },
  ])

/** A clump of reed blades, 1 tall, leaning out from a shared root. */
export function reedClump(): BufferGeometry {
  const random = seeded(31)
  const position: number[] = []
  for (let k = 0; k < 9; k++) {
    const a = random() * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const [r, lean, height, half] = [
      random() * 0.12,
      0.05 + random() * 0.2,
      0.6 + random() * 0.4,
      0.012,
    ]
    const [bx, by] = [r * c, r * s]
    position.push(bx - s * half, by + c * half, 0, bx + s * half, by - c * half, 0)
    position.push(bx + c * lean, by + s * lean, height)
  }
  return built(position)
}
