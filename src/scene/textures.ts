import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'

const loader = new TextureLoader()

/**
 * Loads a tile from public/textures. `across` and `up` are how many times
 * the tile repeats over one unit of the mesh's UVs. Each use gets its own
 * Texture because repeat is a property of the texture, not of the material;
 * the browser still fetches each file only once.
 */
function tile(name: string, across: number, up: number): Texture {
  const texture = loader.load(`${import.meta.env.BASE_URL}textures/${name}.svg`)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  texture.repeat.set(across, up)
  // Line art: the photoreal optics drop it rather than light its ink as paint.
  texture.userData.inked = true
  return texture
}

// The water and glass tiles each depict 8 m × 8 m, and those meshes have UVs in metres.
const PER_METRE = 1 / 8

export const TEXTURE = {
  water: tile('water', PER_METRE, PER_METRE),
  /** transparent glints that slide over the water at their own pace */
  ripples: tile('ripples', PER_METRE * 1.6, PER_METRE * 1.6),
  glass: tile('glass', PER_METRE, PER_METRE),
  /** blossom balls: a sphere's UVs span twice as far around as up */
  blossom: tile('flowers', 2, 1),
  /** flower carpet: ribbon UVs run in ribbon-widths along the strip */
  carpet: tile('flowers', 0.5, 1),
  /** planter lawns: the same boxes, seen mostly from above */
  lawn: tile('grass', 6, 1.5),
}
