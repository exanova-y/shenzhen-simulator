import { Vector3 } from 'three'
import ledger from './rendering.json' with { type: 'json' }

/**
 * Every adjustable value of the v2 optics. Saved values live in
 * rendering.json (committed, bundled into the build); Daylight and the
 * Pipeline read TUNING each frame and the developer panel (Rheostat.tsx)
 * edits it. Plain numbers, not uniforms: the passes are rebuilt when the
 * camera changes, and a panel bound to a pass would go stale.
 *
 * Unsaved panel edits survive a reload as a draft in localStorage; "Save"
 * writes them to rendering.json through the dev server (scripts/ledger.ts).
 */
/**
 * The type is the file itself: a group or key added to rendering.json is typed at once, and
 * code naming one that is not there fails the typecheck. What each value does is written
 * beside it in rendering.json ("//" keys), the one place it is edited.
 */
export type Tuning = typeof ledger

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
