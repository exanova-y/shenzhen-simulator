// Faces for the boat's cargo, drawn on canvases: too fine to model, and read from a few metres.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

const HW = CHROMA.hardware

/** A palette #rrggbb as its red, green and blue, 0–255. */
export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

/** A palette #rrggbb at an alpha, as a canvas rgba(); the palette keeps rgb only. */
export function rgba(hex: string, alpha: number): string {
  return `rgba(${rgb(hex).join(',')},${alpha})`
}

export function canvas(
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
) {
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const pen = sheet.getContext('2d')
  if (pen) draw(pen)
  const texture = new CanvasTexture(sheet)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** The front of a server cabinet: ten units, each with vents, drive bays and a pair of lights. */
export function rackFace(): CanvasTexture {
  return canvas(256, 512, (pen) => {
    pen.fillStyle = HW.rackChassis
    pen.fillRect(0, 0, 256, 512)
    for (let unit = 0; unit < 10; unit++) {
      const y = 10 + unit * 50
      pen.fillStyle = HW.rackUnit
      pen.fillRect(12, y, 232, 42)
      // Vent slots.
      pen.fillStyle = HW.vent
      for (let x = 22; x < 150; x += 9) pen.fillRect(x, y + 8, 4, 26)
      // Drive bays.
      pen.fillStyle = HW.driveBay
      for (let bay = 0; bay < 3; bay++) pen.fillRect(160 + bay * 20, y + 8, 15, 26)
      pen.fillStyle = unit % 4 === 2 ? HW.ledAmber : HW.ledGreen
      pen.fillRect(226, y + 9, 9, 9)
      pen.fillStyle = HW.ledPower
      pen.fillRect(226, y + 24, 9, 9)
    }
  })
}

/** A bare circuit board: green laminate, pale traces, a processor, memory and a gold edge connector. */
export function board(): CanvasTexture {
  return canvas(384, 276, (pen) => {
    pen.fillStyle = HW.laminate
    pen.fillRect(0, 0, 384, 276)
    pen.strokeStyle = HW.trace
    pen.lineWidth = 3
    // Traces run out from the processor and turn once, as routed traces do.
    for (let i = 0; i < 14; i++) {
      const y = 24 + i * 17
      pen.beginPath()
      pen.moveTo(150, 138 + (i - 7) * 6)
      pen.lineTo(100 - (i % 4) * 14, y)
      pen.lineTo(14, y)
      pen.stroke()
    }
    pen.fillStyle = HW.chip
    pen.fillRect(150, 86, 104, 104)
    pen.fillStyle = HW.die
    pen.fillRect(166, 102, 72, 72)
    pen.fillStyle = HW.chip
    for (let stick = 0; stick < 4; stick++) pen.fillRect(282 + stick * 22, 40, 12, 170)
    for (let part = 0; part < 6; part++) pen.fillRect(160 + part * 20, 30, 12, 26)
    pen.fillStyle = HW.edgeGold
    for (let pin = 0; pin < 26; pin++) pen.fillRect(40 + pin * 9, 252, 5, 24)
  })
}
