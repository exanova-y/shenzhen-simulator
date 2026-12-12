import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Metres of walkway one repeat of the culm texture covers, along the lane. */
export const REPEAT = 0.5
const CULMS = 5 // across one repeat: culms about 10 cm thick
const SIZE = 256

/**
 * Split bamboo laid across a deck, drawn in greys so a paint's colour tints it
 * (Paint.tsx): each culm lit along its crown and shaded at its edges, a dark
 * gap between culms, and a node or two where the culm thickens. v runs along
 * the lane, u across it. Seeded, so the deck is the same on every load.
 */
export function culms(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const g = canvas.getContext('2d')!
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const band = SIZE / CULMS
  for (let k = 0; k < CULMS; k++) {
    const y = k * band
    const shade = g.createLinearGradient(0, y, 0, y + band)
    const lit = 235 - Math.floor(random() * 25)
    shade.addColorStop(0, `rgb(${lit - 70},${lit - 70},${lit - 70})`)
    shade.addColorStop(0.45, `rgb(${lit},${lit},${lit})`)
    shade.addColorStop(1, `rgb(${lit - 90},${lit - 90},${lit - 90})`)
    g.fillStyle = shade
    g.fillRect(0, y, SIZE, band)
    g.fillStyle = 'rgb(60,60,60)'
    g.fillRect(0, y, SIZE, 3)
    // Nodes: the ring where one segment of the culm meets the next.
    for (let n = 0; n < 2; n++) {
      const x = random() * SIZE
      g.fillStyle = 'rgb(110,110,110)'
      g.fillRect(x, y + 3, 5, band - 3)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  return texture
}
