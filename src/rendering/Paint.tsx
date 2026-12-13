import { DoubleSide, FrontSide, MeshToonMaterial } from 'three'
import type { Material, Texture } from 'three'
import { V2 } from './regime.ts'
import { coat, SPAN } from './surfaces.ts'
import type { Surface } from './surfaces.ts'
import { scan, toned } from './scanTone.ts'
import { tones } from './southPark.ts'
import { vitreous } from './ink/vitreous.ts'

interface PaintProps {
  color: string
  map?: Texture
  /** surface relief, e.g. leather grain; it breaks up the cel bands without adding ink lines */
  normalMap?: Texture
  /** for an open sheet seen from both faces, such as hanging cloth */
  doubleSided?: boolean
  /** the scanned material this stands for in v2 optics; ignored by the ink look */
  surface?: Surface
  /** metres per unit of the mesh's UVs, for scaling a scanned surface; 1 by default */
  metresPerUV?: number
  /** living skin: in v2 optics light scatters under it (skin.ts); ignored by the ink look */
  skin?: boolean
  /** in the ink look, keep the scan's tone over the flat paint (scanTone.ts); v2 always scans */
  toned?: boolean
  /** in the ink look, glass in this colour, seen through (vitreous.ts); ignored by v2 */
  glazed?: boolean
}

const mixed = new Map<string, MeshToonMaterial>()

/**
 * Flat cel-shaded paint; every surface in the scene uses it so the ink pass
 * reads evenly. One material per distinct paint, shared by every mesh that
 * wears it: three.js sorts what it draws by material and sets a material up
 * once per run of meshes, and with a material apiece that set-up was most of
 * the cost of a draw call. Never freed: the palette is small and fixed.
 * In v2 optics the same call yields a physically based coat instead.
 */
export function Paint({
  color,
  map,
  normalMap,
  doubleSided = false,
  surface,
  metresPerUV,
  skin,
  toned: tonal,
  glazed,
}: PaintProps) {
  let material: Material | undefined
  if (V2) {
    material = coat({ color, map, normalMap, doubleSided, surface, metresPerUV, skin })
  } else if (glazed || surface === 'glass' || surface === 'facade') {
    // Glass is seen through in the ink look (vitreous.ts): panes, curtain wall, parapets.
    material = vitreous(color, map, doubleSided)
  } else {
    const tone = tonal && surface && surface !== 'water' && !map
    const key = `${color}|${map?.uuid}|${normalMap?.uuid}|${doubleSided}|${tone ? `${surface}@${metresPerUV}` : ''}`
    material = mixed.get(key)
    if (!material) {
      const toon = new MeshToonMaterial({
        // The map is drawn in near-white, so `color` tints it like a wash over line art.
        color,
        map: tone ? scan(surface, SPAN[surface] / (metresPerUV ?? 1)) : (map ?? null),
        normalMap: normalMap ?? null,
        gradientMap: tones,
        side: doubleSided ? DoubleSide : FrontSide,
      })
      if (tone) toned(toon)
      mixed.set(key, toon)
      material = toon
    }
  }
  return <primitive object={material} attach="material" />
}
