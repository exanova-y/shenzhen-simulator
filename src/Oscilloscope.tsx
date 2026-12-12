import { FFT, scope } from './acoustics/scope.ts'
import { useRaster } from './useRaster.ts'

const WIDTH = 220
const HEIGHT = 72
const wet = new Float32Array(FFT)
const dry = new Float32Array(FFT)

/**
 * The store song's waveform over the last ~40 ms (scope.ts): faint as released,
 * solid as heard, so the filtering shows as the heard trace going smoother
 * (high frequencies gone), flatter (distance) and later (the path's delay).
 */
export function Oscilloscope() {
  const canvas = useRaster(WIDTH, HEIGHT, paint)
  return <canvas ref={canvas} style={{ width: WIDTH, height: HEIGHT }} aria-hidden />
}

function paint(g: CanvasRenderingContext2D): void {
  g.clearRect(0, 0, WIDTH, HEIGHT)
  const { wet: heard, dry: released } = scope
  const trace = (data: Float32Array, alpha: number) => {
    g.strokeStyle = `rgb(255 255 255 / ${alpha})`
    g.beginPath()
    for (let x = 0; x < WIDTH; x++) {
      const y = HEIGHT / 2 - data[Math.floor((x / WIDTH) * data.length)] * (HEIGHT / 2)
      if (x) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.stroke()
  }
  g.lineWidth = 1.5
  // The centre line, so silence still reads as a scope.
  g.strokeStyle = 'rgb(255 255 255 / 0.25)'
  g.beginPath()
  g.moveTo(0, HEIGHT / 2)
  g.lineTo(WIDTH, HEIGHT / 2)
  g.stroke()
  if (released) {
    released.getFloatTimeDomainData(dry)
    trace(dry, 0.35)
  }
  if (heard) {
    heard.getFloatTimeDomainData(wet)
    trace(wet, 0.95)
  }
}
