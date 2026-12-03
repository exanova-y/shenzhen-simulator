/** Weather state and how it sets the sky and the light. No three.js. */

export type Weather = 'clear' | 'cloudy'

export const WEATHERS: readonly Weather[] = ['clear', 'cloudy']

/** Fraction of the sky under cloud for each weather. */
export const COVERAGE: Record<Weather, number> = { clear: 0, cloudy: 0.8 }

/** Sky pigments, in sRGB hex like the rest of the palette. */
export const SKY = {
  // Cerulean rather than Klein blue: Klein leans violet, which reads as red in the sky.
  zenith: '#0058d6',
  horizon: '#8fcdf7',
  // Greys and cloud whites lean blue, not warm, so the whole dome stays cool.
  overcast: '#c0c8d2',
  sun: '#fff6d8',
  cloudLit: '#f6f9fd',
  cloudShade: '#bfc8d6',
} as const

/** Where the sun stands, in world space (y up). Also places the shadow light. */
export const SUN_POSITION: [number, number, number] = [-150, 300, 120]

// Seconds for the sky to cover about 63 % of the way to a new weather. Weather
// drifts in rather than switching, so the change reads as weather, not a cut.
const SETTLE = 4

/** Exponential approach of `current` to `target` over a frame of `dt` seconds. */
export function relax(current: number, target: number, dt: number): number {
  return target + (current - target) * Math.exp(-dt / SETTLE)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/**
 * Light intensities for a given cloud cover. Cloud blocks the direct beam but
 * scatters it into the diffuse sky light, so the sun dims more than the sky.
 */
export function illumination(coverage: number): { sun: number; sky: number } {
  return { sun: lerp(1.9, 0.45, coverage), sky: lerp(1.35, 1.25, coverage) }
}
