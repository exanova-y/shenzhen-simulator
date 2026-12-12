import { HIGHLIGHT, PAINTED, SHADOW } from './palette.ts'

/**
 * The palette as a 3D look-up table over display colour: every colour the frame can hold is
 * pulled toward the nearest of the paints (PAINTED, chroma/palette.ts), keeping its own light and
 * dark, with shadows turned toward purple and highlights toward cream, as painters shade
 * (public/colour-shading.jpg). Pure arithmetic, no three.js: rendering/chain.ts uploads the table.
 *
 * Worked in OKLab, where distance is close to how different two colours look, so
 * "nearest paint" means nearest to the eye, and lightness can be held while hue moves.
 */

export interface Shading {
  /** 0..1: how far shadows turn toward SHADOW */
  purple: number
  /** 0..1: how far a colour's lightness moves to its paint's; 0 keeps every shade as lit */
  pull: number
}

export const DEFAULT_SHADING: Shading = { purple: 0.6, pull: 0.25 }

type Lab = [number, number, number]

const decode = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const encode = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

/** Display sRGB, 0..1, to OKLab (Björn Ottosson, 2020). */
export function oklab(r: number, g: number, b: number): Lab {
  const [R, G, B] = [decode(r), decode(g), decode(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** OKLab to display sRGB, clipped to 0..1. */
export function srgb([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return linear.map((c) => Math.min(1, Math.max(0, encode(Math.max(0, c))))) as [
    number,
    number,
    number,
  ]
}

export const hex = (h: string): Lab =>
  oklab(
    ...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]),
  )

const PAINTS = Object.values(PAINTED).map(hex)
const [DUSK, CREAM] = [hex(SHADOW), hex(HIGHLIGHT)]
// Softness of the choice between paints, in OKLab units: small enough that each colour
// lands on one paint, large enough that a gradient between two paints does not band.
const SPREAD = 0.035
// Lightness counts for half in choosing a paint: a shaded yellow should stay yellow.
const LIGHT_WEIGHT = 0.5

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** One colour, mapped: OKLab in, OKLab out. */
export function shade([L, a, b]: Lab, { purple, pull }: Shading = DEFAULT_SHADING): Lab {
  const distance = PAINTS.map(
    ([pL, pa, pb]) => (LIGHT_WEIGHT * (L - pL)) ** 2 + (a - pa) ** 2 + (b - pb) ** 2,
  )
  const nearest = Math.min(...distance)
  const weight = distance.map((d) => Math.exp(-(d - nearest) / (2 * SPREAD ** 2)))
  const total = weight.reduce((s, w) => s + w, 0)
  const paint = [0, 1, 2].map(
    (k) => PAINTS.reduce((s, p, i) => s + p[k] * weight[i], 0) / total,
  ) as Lab

  const lightness = lerp(L, paint[0], pull)
  // Below its paint's lightness a colour is in shade, above it in light.
  const dark = smooth(0, 0.35, paint[0] - L) * purple
  const light = smooth(0, 0.3, L - paint[0]) * 0.6
  const tinted: Lab = [
    lightness,
    lerp(lerp(paint[1], DUSK[1], dark), CREAM[1], light),
    lerp(lerp(paint[2], DUSK[2], dark), CREAM[2], light),
  ]
  // Greys (buildings, paving, sky) keep their own hue and take only the violet shadow:
  // pulled onto a paint, the whole city would turn pink or turquoise.
  const chroma = Math.hypot(a, b)
  const neutral: Lab = [
    L,
    lerp(a, DUSK[1], purple * 0.5 * smooth(0.6, 0.1, L)),
    lerp(b, DUSK[2], purple * 0.5 * smooth(0.6, 0.1, L)),
  ]
  const painted = smooth(0.015, 0.06, chroma)
  return [
    lerp(neutral[0], tinted[0], painted),
    lerp(neutral[1], tinted[1], painted),
    lerp(neutral[2], tinted[2], painted),
  ]
}

/** The table: size³ RGBA bytes, red fastest, as three.js's Data3DTexture lays them out. */
export function table(
  size: number,
  shading: Shading = DEFAULT_SHADING,
  into?: Uint8Array,
): Uint8Array {
  const data = into ?? new Uint8Array(size ** 3 * 4)
  let i = 0
  for (let z = 0; z < size; z++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const out = srgb(shade(oklab(x / (size - 1), y / (size - 1), z / (size - 1)), shading))
        data[i++] = Math.round(out[0] * 255)
        data[i++] = Math.round(out[1] * 255)
        data[i++] = Math.round(out[2] * 255)
        data[i++] = 255
      }
  return data
}
