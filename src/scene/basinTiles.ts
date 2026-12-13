import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { PIGMENT } from '../chroma/palette.ts'
import { COURSE, pavingFrame } from '../street/pavement.ts'
import type { Street } from '../street/types.ts'

/** A continuous four-by-four repeat across all basins, registered to the dry paving. */
export function basinTiles(street: Street) {
  const frame = pavingFrame(street)
  const [x, y] = frame?.origin ?? [0, 0]
  const angle = frame?.angle ?? 0
  const pitch = 64
  const size = 4 * pitch
  const pixels = new Uint8Array(size * size * 4)
  const stone = new Color(CHROMA.pavement.pale)
  const joint = new Color(PIGMENT.granite)
  const tint = new Color()
  for (let v = 0; v < size; v++) {
    for (let u = 0; u < size; u++) {
      const a = u % pitch,
        b = v % pitch
      const edge = Math.min(a, b, pitch - 1 - a, pitch - 1 - b)
      const tile = Math.floor(u / pitch) + 4 * Math.floor(v / pitch)
      const tone = 0.75 + 0.2 * Math.sin(tile * 13.7)
      tint.copy(stone).multiplyScalar(tone)
      if (edge === 0) tint.copy(joint)
      if (edge === 1) tint.multiplyScalar(a === 1 || b === 1 ? 1.25 : 0.75)
      const rgb = tint.getHex()
      const i = 4 * (v * size + u)
      pixels[i] = rgb >> 16
      pixels[i + 1] = rgb >> 8
      pixels[i + 2] = rgb
      pixels[i + 3] = 255
    }
  }
  const map = new DataTexture(pixels, size, size)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 8
  map.repeat.setScalar(1 / (4 * COURSE.dark.along))
  map.rotation = angle
  map.center.set(x, y)
  map.offset.set(-x, -y)
  map.needsUpdate = true
  return map
}
