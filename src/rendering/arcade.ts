import { EquirectangularReflectionMapping, HalfFloatType } from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { pmremTexture } from 'three/tsl'
import type { Node } from 'three/webgpu'

/**
 * What the curtain-wall glass reflects: a covered shopping arcade
 * (IndoorEnvironmentHDRI005, public/hdri/SOURCES.md) instead of the open sky,
 * so towers mirror a city of canopies, shopfronts and paving. Its greys land on
 * the spring palette's blues and concrete purples in the palette LUT, which is
 * what colours the glass. One texture, loaded on first use, shared by every pane.
 */
const URL = `${import.meta.env.BASE_URL}hdri/arcade.exr`

let reflected: Node | null = null

export function arcade(): Node {
  if (reflected) return reflected
  const map = new EXRLoader().setDataType(HalfFloatType).load(URL)
  map.mapping = EquirectangularReflectionMapping
  // Prefiltered once it arrives, so rough glass blurs the arcade as rough glass should.
  reflected = pmremTexture(map) as unknown as Node
  return reflected
}
