import { CanvasTexture, SRGBColorSpace } from 'three'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'

/** The board's proportions in metres; the canvas keeps the same ratio. */
export const BOARD = { width: 2.4, height: 1.5 }
const SCALE = 320 // px per metre
const INK = PIGMENT.ink
const RIDER = CHROMA.invitation

/** A cutout executive hanging from a trolley bar by both hands, centred on x, bar at y. */
function rider(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.lineWidth = 7
  c.strokeStyle = INK
  // The cable, running downhill to the right, and the trolley on it.
  c.beginPath()
  c.moveTo(x - 150, y - 62)
  c.lineTo(x + 150, y - 22)
  c.stroke()
  c.fillStyle = PIGMENT.vermilion
  c.fillRect(x - 34, y - 58, 68, 26)
  c.strokeRect(x - 34, y - 58, 68, 26)
  c.beginPath()
  c.moveTo(x - 84, y)
  c.lineTo(x + 84, y)
  c.stroke()
  const part = (fill: string, draw: () => void) => {
    c.beginPath()
    draw()
    c.fillStyle = fill
    c.fill()
    c.stroke()
  }
  // Arms first, so the head overlaps them as on the figure.
  for (const side of [-1, 1]) part(RIDER.shirt, () => c.rect(x + side * 78 - 13, y, 26, 190))
  for (const side of [-1, 1]) part(RIDER.skin, () => c.arc(x + side * 78, y, 17, 0, Math.PI * 2))
  for (const side of [-1, 1]) part(RIDER.shoes, () => c.rect(x + side * 26 - 20, y + 268, 40, 46))
  part(RIDER.shirt, () => {
    c.moveTo(x - 48, y + 172)
    c.lineTo(x + 48, y + 172)
    c.lineTo(x + 62, y + 272)
    c.lineTo(x - 62, y + 272)
    c.closePath()
  })
  part(PIGMENT.vermilion, () => {
    c.moveTo(x - 10, y + 182)
    c.lineTo(x + 10, y + 182)
    c.lineTo(x + 14, y + 246)
    c.lineTo(x, y + 262)
    c.lineTo(x - 14, y + 246)
    c.closePath()
  })
  part(RIDER.skin, () => c.ellipse(x, y + 112, 78, 70, 0, 0, Math.PI * 2))
  // Parted hair, touching eyes and a wide smile.
  part(RIDER.hair, () => c.ellipse(x, y + 84, 80, 44, 0, Math.PI, 0))
  for (const side of [-1, 1]) {
    part(RIDER.eyeWhite, () => c.arc(x + side * 19, y + 110, 19, 0, Math.PI * 2))
    part(INK, () => c.arc(x + side * 13, y + 112, 5, 0, Math.PI * 2))
  }
  c.beginPath()
  c.arc(x, y + 138, 26, 0.15 * Math.PI, 0.85 * Math.PI)
  c.stroke()
}

/** What the rider says, in a bubble whose tail points left at them, and the key to press. */
function bubble(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.lineWidth = 7
  c.fillStyle = RIDER.bubble
  c.beginPath()
  c.roundRect(x, y, w, h, 46)
  c.moveTo(x + 4, y + h * 0.5)
  c.lineTo(x - 60, y + h * 0.72)
  c.lineTo(x + 4, y + h * 0.74)
  c.fill()
  c.stroke()
  // Paint over the stroke where the tail joins the bubble.
  c.fillRect(x + 3, y + h * 0.5 + 4, 8, h * 0.24 - 10)
  c.fillStyle = INK
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = `800 72px system-ui, sans-serif`
  c.fillText('Swing by', x + w / 2, y + h * 0.32, w - 50)
  c.fillText('anytime!', x + w / 2, y + h * 0.7, w - 50)
}

/** The sign at a zipline's launch mast: an executive on the bar saying "Swing by anytime!". */
export function invitation(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = BOARD.width * SCALE
  canvas.height = BOARD.height * SCALE
  const c = canvas.getContext('2d')!
  c.fillStyle = PIGMENT.paper
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.strokeStyle = INK
  c.lineWidth = 14
  c.strokeRect(7, 7, canvas.width - 14, canvas.height - 14)
  rider(c, 190, 110)
  bubble(c, 370, 60, 360, 250)
  // The key that clips on, drawn as a keycap.
  c.lineWidth = 6
  c.fillStyle = RIDER.keycap
  c.beginPath()
  c.roundRect(400, 356, 70, 70, 12)
  c.fill()
  c.stroke()
  c.fillStyle = INK
  c.font = `800 46px system-ui, sans-serif`
  c.fillText('E', 435, 393)
  c.textAlign = 'left'
  c.font = `600 40px system-ui, sans-serif`
  c.fillText('to clip on', 490, 393)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
