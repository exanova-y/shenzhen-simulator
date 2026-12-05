import { Vector3 } from 'three'
import ledger from './rendering.json'

/**
 * Every adjustable value of the photoreal optics. Saved values live in
 * rendering.json (committed, bundled into the build); Daylight and the
 * Pipeline read TUNING each frame and the developer panel (Rheostat.tsx)
 * edits it. Plain numbers, not uniforms: the passes are rebuilt when the
 * camera changes, and a panel bound to a pass would go stale.
 *
 * Unsaved panel edits survive a reload as a draft in localStorage; "Save"
 * writes them to rendering.json through the dev server (scripts/ledger.ts).
 */
export interface Tuning {
  sun: {
    /** compass degrees: 0 north, 90 east; 231 is the ink look's sun, south-west */
    azimuth: number
    /** degrees above the horizon */
    elevation: number
    /** beam irradiance as a multiple of the sky dome's; a clear subtropical day is 6–10 */
    strength: number
    color: string
  }
  sky: {
    /** share of the HDRI dome that lights diffuse shade; low keeps shade blue and dim */
    fill: number
    /** haze extinction per kilometre: Pearl River Delta air, half the light gone by 1.3 km */
    haze: number
  }
  shadow: { bias: number; normalBias: number }
  occlusion: {
    /** metres; a foot's width pools under soles and kerbs without greying façades */
    radius: number
    /** >1 darkens; the paving is pale, so contact must bite to read */
    strength: number
  }
  bounce: {
    /** metres; sunlit paving reaching the shaded façade across the street */
    radius: number
    intensity: number
  }
  water: {
    /** wind ripples, as a multiple of water.ts's waves; 0 is a mirror */
    ripple: number
    /** sky brightness in water and glass, in environment-map units (specular.ts) */
    skyReflectance: number
  }
  reflection: {
    /** the material already reflects the sky map; SSR adds what the map lacks */
    intensity: number
    /** metres along the ray: a tower across the canal */
    distance: number
    thickness: number
  }
  grade: {
    exposure: number
    /** about mid-grey in log2; >1 steepens */
    contrast: number
    saturation: number
    /** white balance: + warms (red up, blue down) */
    warmth: number
    /** shadows only: + cools toward the smoggy cyan of Shenzhen street photography */
    shadeCool: number
  }
}

// Typed here so a field missing from or misnamed in the file fails the typecheck.
const SAVED: Tuning = ledger
const DRAFT = 'tuning'
const DEG = 180 / Math.PI
/** What rendering.json holds now; Save moves it, Revert returns to it. */
let baseline: Tuning = structuredClone(SAVED)
const groups = Object.keys(SAVED) as (keyof Tuning)[]

function load(): Tuning {
  const fresh = structuredClone(SAVED)
  if (typeof localStorage === 'undefined') return fresh
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT) ?? '{}') as Partial<Tuning>
    for (const group of groups) Object.assign(fresh[group], draft[group])
  } catch {
    // A malformed draft is dropped; the saved values stand.
  }
  return fresh
}

export const TUNING: Tuning = load()

/** True while the panel's values differ from rendering.json. */
export function unsaved() {
  return JSON.stringify(TUNING) !== JSON.stringify(baseline)
}

/** Keeps the edits as a draft, or no draft when they equal rendering.json. */
export function draft() {
  if (unsaved()) localStorage.setItem(DRAFT, JSON.stringify(TUNING))
  else localStorage.removeItem(DRAFT)
}

/** Back to rendering.json, in place, so anything bound to TUNING stays bound. */
export function revert() {
  for (const group of groups) Object.assign(TUNING[group], structuredClone(baseline[group]))
  draft()
}

/** Writes TUNING to rendering.json. Dev server only; rejects if it is not running. */
export async function commit() {
  const response = await fetch('/__rendering', { method: 'POST', body: JSON.stringify(TUNING) })
  if (!response.ok) throw new Error(`rendering.json not written: ${response.status}`)
  baseline = structuredClone(TUNING)
  draft()
}

/** Unit vector toward the sun, world space (y up, north −z), from TUNING. */
export function sunDirection(target: Vector3): Vector3 {
  const a = TUNING.sun.azimuth / DEG
  const e = TUNING.sun.elevation / DEG
  return target.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e))
}
