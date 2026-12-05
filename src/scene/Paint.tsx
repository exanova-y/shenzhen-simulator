import { DoubleSide, FrontSide, MeshToonMaterial } from 'three'
import type { Material, Texture } from 'three'
import { PHOTOREAL } from '../rendering/regime.ts'
import { coat } from '../rendering/surfaces.ts'
import type { Surface } from '../rendering/surfaces.ts'
import { tones } from './toon.ts'

interface PaintProps {
  color: string
  map?: Texture
  /** surface relief, e.g. leather grain; it breaks up the cel bands without adding ink lines */
  normalMap?: Texture
  /** for an open sheet seen from both faces, such as hanging cloth */
  doubleSided?: boolean
  /** the scanned material this stands for in photoreal optics; ignored by the ink look */
  surface?: Surface
  /** metres per unit of the mesh's UVs, for scaling a scanned surface; 1 by default */
  metresPerUV?: number
}

const mixed = new Map<string, MeshToonMaterial>()

/**
 * Flat cel-shaded paint; every surface in the scene uses it so the ink pass
 * reads evenly. One material per distinct paint, shared by every mesh that
 * wears it: three.js sorts what it draws by material and sets a material up
 * once per run of meshes, and with a material apiece that set-up was most of
 * the cost of a draw call. Never freed: the palette is small and fixed.
 * In photoreal optics the same call yields a physically based coat instead.
 */
export function Paint({
  color,
  map,
  normalMap,
  doubleSided = false,
  surface,
  metresPerUV,
}: PaintProps) {
  let material: Material | undefined
  if (PHOTOREAL) {
    material = coat({ color, map, normalMap, doubleSided, surface, metresPerUV })
  } else {
    const key = `${color}|${map?.uuid}|${normalMap?.uuid}|${doubleSided}`
    material = mixed.get(key)
    if (!material) {
      const toon = new MeshToonMaterial({
        // The map is drawn in near-white, so `color` tints it like a wash over line art.
        color,
        map: map ?? null,
        normalMap: normalMap ?? null,
        gradientMap: tones,
        side: doubleSided ? DoubleSide : FrontSide,
      })
      mixed.set(key, toon)
      material = toon
    }
  }
  return <primitive object={material} attach="material" />
}
