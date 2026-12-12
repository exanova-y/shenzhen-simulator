// Speech bubbles drawn on a canvas: the art shared by scripted talk (Speech) and shouts (Shout).
import { CanvasTexture, DoubleSide, MeshBasicMaterial, SRGBColorSpace } from 'three'
import type { Material, Texture } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.bubble.outline
export const WIDTH = 512 // canvas pixels
const PAD = 28
const LEADING = 40
const TAIL = 34 // pixels the pointer hangs below the bubble
const FONT = '600 30px "Avenir Next", Helvetica, Arial, sans-serif'
// The bubble is a metre and a half wide in the street.
export const METRES = 1.5 / WIDTH

/** Breaks `text` into lines no wider than `width` pixels in the current font. */
function wrap(pen: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && pen.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

/** A white bubble with an ink outline and a pointer down at the speaker. */
export function draw(text: string): { texture: CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')!
  pen.font = FONT
  const lines = wrap(pen, text, WIDTH - PAD * 2)
  const body = PAD * 2 + lines.length * LEADING
  canvas.width = WIDTH
  canvas.height = body + TAIL
  pen.fillStyle = CHROMA.bubble.paper
  pen.strokeStyle = INK
  pen.lineWidth = 6
  pen.beginPath()
  pen.roundRect(3, 3, WIDTH - 6, body - 6, 36)
  pen.fill()
  pen.stroke()
  // The pointer is drawn over the outline, then its join is painted out.
  pen.beginPath()
  pen.moveTo(WIDTH / 2 - 26, body - 6)
  pen.lineTo(WIDTH / 2 - 6, body + TAIL - 4)
  pen.lineTo(WIDTH / 2 + 18, body - 6)
  pen.fill()
  pen.stroke()
  pen.fillRect(WIDTH / 2 - 22, body - 12, 37, 10)
  pen.fillStyle = INK
  pen.font = FONT // resizing the canvas resets its state
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  lines.forEach((line, i) => pen.fillText(line, WIDTH / 2, PAD + LEADING * (i + 0.5)))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, aspect: canvas.height / canvas.width }
}

/**
 * The bubble as the ink pass sees it: cut out like the paint, and flat towards
 * the camera. A plain normal material would fill the whole rectangle, and the
 * ink pass would trace that rectangle's edges as a black box. Built on a stock
 * material so it bends round the torus with the bubble (curvature.ts).
 */
export function cutout(map: Texture): Material {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.5, side: DoubleSide })
  material.toneMapped = false
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      'gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0);',
    )
  }
  material.customProgramCacheKey = () => 'bubble-normals'
  return material
}
