import { Color, Float32BufferAttribute, PlaneGeometry } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { RAILGUN } from '../physics/railgunImpulse.ts'

export const CROSS = 41
export const WIDTH = 52
export const BLAST_END = RAILGUN.afterglow
export const EXPAND = 0.8
// Let the first stars appear along the trail before the tall cross rises.
export const GLARE_START = 0.15

export const riseAt = (t: number) => 1 - (1 - min(1, max(0, t / EXPAND))) ** 3
export const glareHeight = (t: number) => 1 + (RAILGUN.height - 1) * riseAt(t)
export const glareCenter = (t: number) => CROSS * (glareHeight(t) / RAILGUN.height)

export const rainbowBands = (
  [
    { ring: 'inner', width: 0.036, delay: 0.06, opacity: 0.7 },
    { ring: 'outer', width: 0.044, delay: 0.12, opacity: 0.4 },
  ] as const
).flatMap((band) => [
  { ...band, plane: 'tangent' as const },
  { ...band, plane: 'level' as const },
])

/** Street Z is up. Each vertical circle rises by its own radius to keep its foot at Z = 0. */
export function ringPose(plane: 'tangent' | 'level', metres: number, center: number) {
  const radius = metres * (center / CROSS)
  return plane === 'tangent'
    ? { radius, height: radius, tilt: Math.PI / 2 }
    : { radius, height: center, tilt: 0 }
}

/** All lingering effects fade on the impact clock, even those that appear later. */
export function blastOpacity(t: number) {
  if (t < 0 || t >= BLAST_END) return 0
  const u = t / BLAST_END
  return (1 - u) ** 2 * (1 + 2 * u)
}

const columns = 96
const rows = 128
const { exp, abs, min, max } = Math

/** Pack vertices along the two thin rays, leaving the broad violet bloom coarse.
 * A unit plane lets the street renderer bend the light with the rest of the scene. */
export function blastLight() {
  const plane = new PlaneGeometry(1, 1, columns, rows)
  const p = plane.attributes.position
  const colors = new Float32BufferAttribute(new Float32Array(p.count * 4), 4)
  const core = new Color(CHROMA.blast.core)
  const bloom = new Color(CHROMA.blast.bloom)
  const fringe = new Color(CHROMA.blast.fringe)
  const color = new Color()
  for (let i = 0; i < p.count; i++) {
    const u = (2 * (i % (columns + 1))) / columns - 1
    const v = 1 - Math.floor(i / (columns + 1)) / rows
    const sx = u * abs(u)
    const h = v / 0.75
    const z =
      h <= 1 ? CROSS * h * h * (3 - 2 * h) : CROSS + (RAILGUN.height - CROSS) * ((h - 1) * 3) ** 2
    p.setXYZ(i, sx / 2, z / RAILGUN.height, 0)
    const x = (abs(sx) * WIDTH) / 2
    const y = abs(z - CROSS)
    const r = Math.hypot(x, y)
    const shaft = exp(-x / (0.42 + 0.3 * exp(-y / 4)) - max(0, z - CROSS) * 0.16)
    const arms = exp(-y / 0.34 - x / 8)
    const spikes = exp(-abs(x - y) / 0.11 - r / 2.5)
    const base = exp(-Math.hypot(x, z - 1) / 3)
    const white = min(1, 4 * shaft + 5 * arms + spikes + 2 * base + 2 * exp(-r / 1.6))
    const halo = exp(-r / 6) + 0.62 * exp(-x / 2.6) + exp(-y / 1.3 - x / 10) + base
    const edge = min(1, (WIDTH / 2 - x) / 6, (RAILGUN.height - z) / 3)
    color
      .copy(bloom)
      .lerp(fringe, min(1, white * 1.6))
      .lerp(core, white)
    colors.setXYZW(i, color.r, color.g, color.b, max(0, edge) * min(1, white + halo * 0.62))
  }
  plane.setAttribute('color', colors)
  return plane
}
