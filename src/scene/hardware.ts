// Faces for the boat's cargo, drawn on canvases: too fine to model, and read from a few metres.
import { CanvasTexture, SRGBColorSpace } from 'three'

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
    pen.fillStyle = '#0e0f12'
    pen.fillRect(0, 0, 256, 512)
    for (let unit = 0; unit < 10; unit++) {
      const y = 10 + unit * 50
      pen.fillStyle = '#3b3e46'
      pen.fillRect(12, y, 232, 42)
      // Vent slots.
      pen.fillStyle = '#15161a'
      for (let x = 22; x < 150; x += 9) pen.fillRect(x, y + 8, 4, 26)
      // Drive bays.
      pen.fillStyle = '#23252b'
      for (let bay = 0; bay < 3; bay++) pen.fillRect(160 + bay * 20, y + 8, 15, 26)
      pen.fillStyle = unit % 4 === 2 ? '#ffb020' : '#7dff3a'
      pen.fillRect(226, y + 9, 9, 9)
      pen.fillStyle = '#76b900'
      pen.fillRect(226, y + 24, 9, 9)
    }
  })
}

/** A bare circuit board: green laminate, pale traces, a processor, memory and a gold edge connector. */
export function board(): CanvasTexture {
  return canvas(384, 276, (pen) => {
    pen.fillStyle = '#1f6b3a'
    pen.fillRect(0, 0, 384, 276)
    pen.strokeStyle = '#59b877'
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
    pen.fillStyle = '#17181c'
    pen.fillRect(150, 86, 104, 104)
    pen.fillStyle = '#b9bcc4'
    pen.fillRect(166, 102, 72, 72)
    pen.fillStyle = '#17181c'
    for (let stick = 0; stick < 4; stick++) pen.fillRect(282 + stick * 22, 40, 12, 170)
    for (let part = 0; part < 6; part++) pen.fillRect(160 + part * 20, 30, 12, 26)
    pen.fillStyle = '#d6b24a'
    for (let pin = 0; pin < 26; pin++) pen.fillRect(40 + pin * 9, 252, 5, 24)
  })
}
