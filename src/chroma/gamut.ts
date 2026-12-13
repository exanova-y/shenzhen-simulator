import type { Species } from '../street/species.ts'
import { ARTIFACTS } from './artifacts.ts'
import { AUTOMATA } from './automata.ts'
import { CONVEYANCES } from './conveyances.ts'
import { COSMOS } from './cosmos.ts'
import { ENVIRONS } from './environs.ts'
import { FLOTILLA } from './flotilla.ts'
import { HYDROPHYTES } from './hydrophytes.ts'
import { HILLSIDE, LUT, METROPOLITAN, PALETTE, PIGMENT, SPRING, SUNSET } from './palette.ts'
import { POPULACE } from './populace.ts'
import { PROTAGONISTS } from './protagonists.ts'
import { SIGNAGE } from './signage.ts'

/**
 * Every colour in the world as one object: CHROMA.<group>, where a module's own colours are the
 * group named after it. The shared palettes are edited in palette.ts, the rest in the domain files
 * imported above (apart for the 200-line limit). This file only gathers and checks them.
 */

const HEX = /^#[0-9a-fA-F]{6}$/

/** Fails at load on a mistyped hex rather than painting black. */
function checked<T>(value: T): T {
  const walk = (v: unknown): void => {
    if (typeof v === 'string' && v.startsWith('#') && !HEX.test(v))
      throw new Error(`palette: "${v}" is not #rrggbb`)
    if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(value)
  return value
}

export const CHROMA = checked({
  PALETTE,
  SPRING,
  METROPOLITAN,
  SUNSET,
  HILLSIDE,
  PIGMENT,
  LUT,
  ...ENVIRONS,
  ...COSMOS,
  ...POPULACE,
  ...PROTAGONISTS,
  ...CONVEYANCES,
  ...FLOTILLA,
  ...HYDROPHYTES,
  ...ARTIFACTS,
  ...AUTOMATA,
  ...SIGNAGE,
})

// ---- What they paint ----
export const SKY_GRADIENT = CHROMA.SKY_GRADIENT as unknown as [string, number][]
export const SKY = CHROMA.SKY
export const { FIRMAMENT, HINTERLAND, ENDCAP } = CHROMA
type Scheme = Record<'wall' | 'band' | 'roof', string>
export const BUILDINGS = CHROMA.BUILDINGS as readonly Scheme[]
export const BUILDINGS_INK = CHROMA.BUILDINGS_INK as readonly Scheme[]

export interface PlantColour {
  crown: string
  leaf?: string
  bloom?: string
  accent?: string
  /** trunk and roots, for a tree drawn in code rather than from a model */
  bark?: string
}
export const PLANTS = CHROMA.PLANTS as Record<Species, PlantColour>
export const GROUNDCOVER = CHROMA.GROUNDCOVER
