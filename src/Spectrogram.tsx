import { FFT, scope } from './acoustics/scope.ts'
import { useRaster } from './useRaster.ts'

const WIDTH = 220 // px; one column per frame, so about 4 s of history at 60 fps
const HEIGHT = 140
const LOW = 40 // Hz at the bottom edge
const HIGH = 20000 // Hz at the top edge
// Full scale of getByteFrequencyData: maxDecibels (−30 dB by default) reads 255.
const BYTE = 255

// The scrolling history, kept off screen so the spectrum curves can be drawn over it fresh.
const history = document.createElement('canvas')
const wet = new Uint8Array(FFT / 2)
const dry = new Uint8Array(FFT / 2)

/** Which analyser bin sits at row `y` (0 at the top): log frequency, as the ear hears pitch. */
function bin(y: number, sampleRate: number): number {
  const f = LOW * (HIGH / LOW) ** (1 - y / HEIGHT)
  return Math.min(FFT / 2 - 1, Math.round((f * FFT) / sampleRate))
}

/**
 * The store song as heard, frequency up and time to the left, white on indigo
 * (scope.ts). Over it, the spectrum right now: faint as released, solid as heard,
 * so the filters show as the gap between them: the air's low-pass taking the top
 * off with distance, the street PA's narrow band, the level falling with range.
 */
export function Spectrogram() {
  const canvas = useRaster(WIDTH, HEIGHT, paint)
  return <canvas ref={canvas} style={{ width: WIDTH, height: HEIGHT }} aria-hidden />
}

function paint(g: CanvasRenderingContext2D): void {
  const { wet: heard, dry: released } = scope
  const ratio = g.canvas.width / WIDTH
  if (history.width !== g.canvas.width) {
    history.width = g.canvas.width
    history.height = g.canvas.height
  }
  const h = history.getContext('2d')!
  // Scroll one column left, then paint the newest at the right edge.
  // 'copy', not the default blend: blending the shifted image over itself piles up its alpha into solid white.
  h.globalCompositeOperation = 'copy'
  h.drawImage(history, -ratio, 0)
  h.globalCompositeOperation = 'source-over'
  h.clearRect(history.width - ratio, 0, ratio, history.height)
  if (heard) {
    heard.getByteFrequencyData(wet)
    const rate = heard.context.sampleRate
    for (let y = 0; y < HEIGHT; y++) {
      h.fillStyle = `rgb(255 255 255 / ${(wet[bin(y, rate)] / BYTE) ** 2})`
      h.fillRect(history.width - ratio, y * ratio, ratio, ratio)
    }
  }
  g.clearRect(0, 0, WIDTH, HEIGHT)
  g.drawImage(history, 0, 0, WIDTH, HEIGHT)
  if (!heard || !released) return

  released.getByteFrequencyData(dry)
  const rate = heard.context.sampleRate
  const curve = (data: Uint8Array, alpha: number) => {
    g.strokeStyle = `rgb(255 255 255 / ${alpha})`
    g.beginPath()
    for (let y = 0; y < HEIGHT; y++) {
      const x = WIDTH * (1 - 0.35 * (data[bin(y, rate)] / BYTE))
      if (y) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.stroke()
  }
  g.lineWidth = 1.5
  curve(dry, 0.35)
  curve(wet, 0.95)
}
