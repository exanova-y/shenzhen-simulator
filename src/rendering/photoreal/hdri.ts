import { Color, FloatType, Vector3 } from 'three'
import type { DataTexture } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { TUNING } from '../tuning.ts'

/**
 * The 360° light of a photographed sky (public/hdri, see scripts/hdri.ts),
 * measured on the CPU once at load:
 *
 * - The sun is found as the brightest region and clipped out of the map. The
 *   scene's DirectionalLight is the only sun, so every bit of direct light
 *   casts a shadow; an unclipped HDRI sun would light the shade a second time.
 * - What was clipped is integrated into the sun's irradiance and colour, and
 *   the rest into the dome's irradiance on level ground. Their ratio is the
 *   photographed sun-to-sky balance, which the caller keeps.
 * - The sun's azimuth is reported so the dome can be turned to put its bright
 *   side behind the scene's sun.
 */
export interface Measured {
  /** equirectangular, float, sun removed; CPU data kept (SSR can sample it) */
  texture: DataTexture
  /** unit vector toward the photographed sun, in the map's own frame */
  sun: Vector3
  /** the photographed sun's colour, or null when cloud hid it */
  sunColor: Color | null
  /** direct-sun irradiance facing the sun, over dome irradiance on a level surface */
  ratio: number
  /** dome irradiance on a level surface at environmentIntensity 1, as asked for */
  sky: number
}

/**
 * @param dome what the sky, sun clipped, should put on level ground at
 * environmentIntensity 1; the map is rescaled to it, so its brightness no
 * longer depends on how the photograph was exposed.
 */
export async function measure(url: string, dome: number): Promise<Measured> {
  // A pixel brighter than this many times the brightest-percentile sky is sun.
  const { sunThreshold, skyPercentile } = TUNING.hdri
  const texture = (await new HDRLoader().setDataType(FloatType).loadAsync(url)) as DataTexture
  const {
    width: w,
    height: h,
    data,
  } = texture.image as {
    width: number
    height: number
    data: Float32Array
  }
  // Rows run top to bottom in the file; row 0 is the zenith.
  const dir = (x: number, y: number) => {
    const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2 // matches three's equirectUV
    const theta = (0.5 - (y + 0.5) / h) * Math.PI // elevation
    return new Vector3(
      Math.cos(phi) * Math.cos(theta),
      Math.sin(theta),
      Math.sin(phi) * Math.cos(theta),
    )
  }
  const solidAngle = (y: number) =>
    ((2 * Math.PI) / w) * (Math.PI / h) * Math.cos((0.5 - (y + 0.5) / h) * Math.PI)
  const lum = (i: number) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]

  const upper: number[] = []
  for (let y = 0; y < h / 2; y++) for (let x = 0; x < w; x++) upper.push(lum((y * w + x) * 4))
  upper.sort((a, b) => a - b)
  const bright = upper[Math.floor(upper.length * skyPercentile)]
  const cap = bright * sunThreshold

  const sun = new Vector3()
  // Where the sky glows brightest: the sun's place when cloud hides its disc.
  const glow = new Vector3()
  const sunRgb = [0, 0, 0]
  let sunE = 0
  let skyE = 0
  for (let y = 0; y < h; y++) {
    const dw = solidAngle(y)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const l = lum(i)
      const d = dir(x, y)
      if (l > bright && d.y > 0) glow.addScaledVector(d, (l - bright) * dw)
      if (l > cap) {
        // Keep the sky's own brightness there; the excess is the sun.
        const k = cap / l
        const excess = (l - cap) * dw
        sun.addScaledVector(d, excess)
        for (let c = 0; c < 3; c++) {
          sunRgb[c] += data[i + c] * (1 - k) * dw
          data[i + c] *= k
        }
        sunE += excess * Math.max(d.y, 0)
      }
      skyE += Math.min(l, cap) * Math.max(d.y, 0) * dw
    }
  }
  const scale = dome / skyE
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= scale
    data[i + 1] *= scale
    data[i + 2] *= scale
  }
  texture.needsUpdate = true
  const peak = Math.max(...sunRgb)
  const seen = sunE > 0
  sun.copy(seen ? sun : glow.lengthSq() > 0 ? glow : new Vector3(0, 1, 0)).normalize()
  return {
    texture,
    sun,
    // A hidden sun has no colour to measure; the caller keeps its own.
    sunColor: seen ? new Color(sunRgb[0] / peak, sunRgb[1] / peak, sunRgb[2] / peak) : null,
    // Per unit of beam, not per unit of ground: the scene's sun stands at its own
    // elevation, so the photographed one's cosine must come out.
    ratio: sunE / Math.max(sun.y, 0.1) / skyE,
    sky: dome,
  }
}
