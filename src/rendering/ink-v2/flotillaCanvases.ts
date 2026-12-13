// Canvas faces for the vendor sampan: the canopy's basket weave and the oscilloscopes' screens.
// Each is drawn once and shared, so every scope's trace scrolls in step from one offset.
import { RepeatWrapping } from 'three'
import type { CanvasTexture } from 'three'
import { board, canvas } from '../../scene/hardware.ts'
import { CHROMA } from '../../chroma/gamut.ts'

const SCOPE = CHROMA.benchOscilloscope
const BOAT = CHROMA.vendorSampan

function once(draw: () => CanvasTexture): () => CanvasTexture {
  let made: CanvasTexture | undefined
  return () => (made ??= draw())
}

/** Split bamboo woven over-two-under-two: strips alternate direction in 32-pixel squares. */
export const basketWeave = once(() => {
  const texture = canvas(128, 128, (pen) => {
    pen.fillStyle = BOAT.weaveDark
    pen.fillRect(0, 0, 128, 128)
    pen.fillStyle = BOAT.weaveLight
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const along = (row + col) % 2 === 0
        for (let strip = 0; strip < 4; strip++) {
          const a = strip * 8 + 1
          if (along) pen.fillRect(col * 32 + 1, row * 32 + a, 30, 6)
          else pen.fillRect(col * 32 + a, row * 32 + 1, 6, 30)
        }
      }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
})

/**
 * A scope's screen: graticule over dark phosphor and a damped sine trace. The trace wraps
 * seamlessly, so sliding offset.x makes it run across the screen like a free-running sweep.
 */
export const phosphorTrace = once(() => {
  const texture = canvas(256, 192, (pen) => {
    pen.fillStyle = SCOPE.tube
    pen.fillRect(0, 0, 256, 192)
    pen.strokeStyle = SCOPE.graticule
    pen.lineWidth = 2
    for (let x = 0; x <= 256; x += 32) pen.strokeRect(x, 0, 0, 192)
    for (let y = 0; y <= 192; y += 32) pen.strokeRect(0, y, 256, 0)
    pen.strokeStyle = SCOPE.phosphor
    pen.lineWidth = 5
    pen.beginPath()
    for (let x = 0; x <= 256; x += 2) {
      // Two whole periods of each component across the width, so the left and right edges meet.
      const u = (x / 256) * Math.PI * 2
      const y = 96 - 52 * Math.sin(u * 2) - 14 * Math.sin(u * 6)
      if (x === 0) pen.moveTo(x, y)
      else pen.lineTo(x, y)
    }
    pen.stroke()
  })
  texture.wrapS = RepeatWrapping
  return texture
})

/** The bare circuit board of hardware.ts, drawn once for all the boat's boards. */
export const laminate = once(board)
