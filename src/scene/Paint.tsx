import { DoubleSide, FrontSide, MeshToonMaterial } from 'three'
import type { Texture } from 'three'
import { tones } from './toon.ts'

interface PaintProps {
  color: string
  map?: Texture
  /** surface relief, e.g. leather grain; it breaks up the cel bands without adding ink lines */
  normalMap?: Texture
  /** for an open sheet seen from both faces, such as hanging cloth */
  doubleSided?: boolean
}

const mixed = new Map<string, MeshToonMaterial>()

/**
 * Flat cel-shaded paint; every surface in the scene uses it so the ink pass
 * reads evenly. One material per distinct paint, shared by every mesh that
 * wears it: three.js sorts what it draws by material and sets a material up
 * once per run of meshes, and with a material apiece that set-up was most of
 * the cost of a draw call. Never freed: the palette is small and fixed.
 */
export function Paint({ color, map, normalMap, doubleSided = false }: PaintProps) {
  const key = `${color}|${map?.uuid}|${normalMap?.uuid}|${doubleSided}`
  let material = mixed.get(key)
  if (!material) {
    material = new MeshToonMaterial({
      // The map is drawn in near-white, so `color` tints it like a wash over line art.
      color,
      map: map ?? null,
      normalMap: normalMap ?? null,
      gradientMap: tones,
      side: doubleSided ? DoubleSide : FrontSide,
    })
    mixed.set(key, material)
  }
  return <primitive object={material} attach="material" />
}
