// Canvas art for the flautist's pitch: his lettered carton, his payment code, his enamel mug.
import { CanvasTexture, SRGBColorSpace } from 'three'

const INK = '#15161a'
const BRUSH = '"Kaiti SC", "STKaiti", "KaiTi", serif'

function paper(width: number, height: number, paint: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  if (pen) paint(pen)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A torn carton flap brushed in marker: 笛子独奏《梁祝》, and a thank-you. */
export function placard(): CanvasTexture {
  return paper(440, 304, (pen) => {
    pen.fillStyle = '#c99d63'
    pen.fillRect(0, 0, 440, 304)
    pen.fillStyle = INK
    pen.textAlign = 'center'
    pen.font = `bold 46px ${BRUSH}`
    pen.fillText('笛子独奏', 220, 80)
    pen.font = `bold 92px ${BRUSH}`
    pen.fillText('《梁祝》', 214, 190)
    pen.font = `34px ${BRUSH}`
    pen.fillText('谢谢好心人', 228, 262)
  })
}

// A deterministic scatter, so the code is the same on every load; it encodes nothing.
function modules(size: number): boolean[] {
  let seed = 20260
  return Array.from({ length: size * size }, () => {
    seed = (seed * 16807) % 2147483647
    return seed % 2 === 0
  })
}

/** A QR-like code on a green card under 扫码赞赏 ("scan to tip"): it decodes to nothing. */
export function card(): CanvasTexture {
  return paper(240, 320, (pen) => {
    pen.fillStyle = '#1aad19'
    pen.fillRect(0, 0, 240, 320)
    pen.fillStyle = '#ffffff'
    pen.fillRect(20, 70, 200, 200)
    pen.textAlign = 'center'
    pen.font = 'bold 34px "PingFang SC", sans-serif'
    pen.fillText('扫码赞赏', 120, 50)
    const size = 21
    const cell = 180 / size
    const grid = modules(size)
    pen.fillStyle = INK
    grid.forEach((dark, i) => {
      if (dark) pen.fillRect(30 + (i % size) * cell, 80 + Math.floor(i / size) * cell, cell, cell)
    })
    // The three finder squares in the corners, painted over the scatter on a white margin,
    // are what make it read as a QR code at a glance.
    for (const [col, row] of [
      [0, 0],
      [size - 7, 0],
      [0, size - 7],
    ]) {
      const [x, y] = [30 + col * cell, 80 + row * cell]
      pen.fillStyle = '#ffffff'
      pen.fillRect(x - cell, y - cell, cell * 9, cell * 9)
      pen.fillStyle = INK
      pen.fillRect(x, y, cell * 7, cell * 7)
      pen.fillStyle = '#ffffff'
      pen.fillRect(x + cell, y + cell, cell * 5, cell * 5)
      pen.fillStyle = INK
      pen.fillRect(x + cell * 2, y + cell * 2, cell * 3, cell * 3)
    }
    pen.fillStyle = '#ffffff'
    pen.font = '22px "PingFang SC", sans-serif'
    pen.fillText('微信 · 支付宝', 120, 302)
  })
}

/** White enamel round the mug: a red star and 为人民服务, "serve the people", as on the old ones. */
export function mug(): CanvasTexture {
  return paper(512, 128, (pen) => {
    pen.fillStyle = '#f4f2ec'
    pen.fillRect(0, 0, 512, 128)
    pen.fillStyle = '#c4161c'
    pen.textAlign = 'center'
    pen.font = 'bold 40px "Kaiti SC", "STKaiti", serif'
    pen.fillText('为人民服务', 128, 82)
    pen.font = '56px serif'
    pen.fillText('★', 330, 86)
  })
}
