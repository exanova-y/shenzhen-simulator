import { CanvasTexture, SRGBColorSpace } from 'three'

const SIZE = 256
const VEINS = 22 // ribs radiating from the stalk, as on the underside of a Victoria pad

/**
 * The veins of a round leaf seen from above, in greys so each pad's tint shows through
 * (Paint.tsx): ribs from the middle to the edge, and the cross-veins between them that
 * give a Victoria pad its quilted look, drawn as faint rings. Mapped in plan, middle at
 * the texture's centre; shared by the Victoria pads and the lotus leaves.
 */
export function padVenation(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const g = canvas.getContext('2d')!
  const middle = SIZE / 2
  const sheen = g.createRadialGradient(middle, middle, 0, middle, middle, middle)
  sheen.addColorStop(0, 'rgb(250,250,250)')
  sheen.addColorStop(1, 'rgb(222,222,222)')
  g.fillStyle = sheen
  g.fillRect(0, 0, SIZE, SIZE)
  g.strokeStyle = 'rgb(200,200,200)'
  g.lineWidth = 1.5
  for (let ring = 1; ring <= 5; ring++) {
    g.beginPath()
    // A polygon, not a circle: the cross-veins run straight from rib to rib.
    for (let k = 0; k <= VEINS; k++) {
      const a = (k / VEINS) * Math.PI * 2
      const r = (middle * ring) / 5.4
      g.lineTo(middle + r * Math.cos(a), middle + r * Math.sin(a))
    }
    g.stroke()
  }
  g.strokeStyle = 'rgb(165,165,165)'
  g.lineWidth = 2.5
  for (let k = 0; k < VEINS; k++) {
    const a = (k / VEINS) * Math.PI * 2
    g.beginPath()
    g.moveTo(middle, middle)
    g.lineTo(middle + middle * Math.cos(a), middle + middle * Math.sin(a))
    g.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
