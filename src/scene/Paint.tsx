import type { Texture } from 'three'
import { tones } from './toon.ts'

/** Flat cel-shaded paint; every surface in the scene uses it so the ink pass reads evenly. */
export function Paint({ color, map }: { color: string; map?: Texture }) {
  // The map is drawn in near-white, so `color` tints it like a wash over line art.
  return <meshToonMaterial color={color} map={map ?? null} gradientMap={tones} />
}
