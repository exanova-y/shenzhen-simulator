// The civic board's face: a stock "socialist core values" (社会主义核心价值观) poster, the
// twelve values in three rows under the title, as these boards show all over China.
import { SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'

// public/textures/psaCoreValues.jpg is 940 × 467 px.
export const ASPECT = 467 / 940 // height over width

let made: Texture | null = null

/** The board's face, loaded once and shared by both sides. */
export function proclamation(): Texture {
  if (made) return made
  made = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/psaCoreValues.jpg`)
  made.colorSpace = SRGBColorSpace
  made.anisotropy = 8
  return made
}
