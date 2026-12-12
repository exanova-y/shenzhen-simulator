import { useRaster } from './useRaster.ts'
import { telemetry } from './acoustics/telemetry.ts'
import type { Point } from './street/types.ts'
import { CHROMA } from './chroma/gamut.ts'

const SIZE = 220 // px, the square canvas
const RADIUS = 40 // m from the walker to the canvas edge
const SCALE = SIZE / 2 / RADIUS // px per m
// Linear level of a full-strength echo (PEAK × REFLECT in propagation.ts): its line draws opaque.
const LOUD = 0.47
const PIN = { head: 10, stem: 30 } // px; the pin's tip is the walker
// The path colour as r g b channels, so each dash can carry its own loudness as alpha.
const PATH = [1, 3, 5].map((i) => parseInt(CHROMA.echogram.path.slice(i, i + 2), 16))

/**
 * The sound field in plan, turned so the way the walker faces is up; white on
 * indigo, no text: the walker as a pin, and each first-order echo (reflections.ts)
 * as a dashed line from the walker out to where it bounces, more opaque the
 * louder it arrives, with a fainter dash on from the bounce back to the speaker;
 * every echo in reach, not only the few voiced, and the direct sound as a solid line.
 */
export function Echogram() {
  const canvas = useRaster(SIZE, SIZE, paint)
  return (
    <canvas
      ref={canvas}
      style={{ width: SIZE, height: SIZE }}
      role="img"
      aria-label="Sound reflections map"
    />
  )
}

function paint(g: CanvasRenderingContext2D): void {
  const { ear, yaw, source, bounces } = telemetry.field
  const [cx, cy] = [SIZE / 2, SIZE / 2]
  // Heading up: the walker's forward (camera yaw 0 faces north, turning left) and right,
  // in street x east, y north.
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
  const px = (p: Point): [number, number] => {
    const [dx, dy] = [p[0] - ear[0], p[1] - ear[1]]
    return [cx + (dx * cos + dy * sin) * SCALE, cy - (-dx * sin + dy * cos) * SCALE]
  }
  const dash = (from: Point, to: Point, alpha: number) => {
    g.strokeStyle = `rgb(${PATH.join(' ')} / ${alpha})`
    g.beginPath()
    g.moveTo(...px(from))
    g.lineTo(...px(to))
    g.stroke()
  }
  g.clearRect(0, 0, SIZE, SIZE)

  g.lineWidth = 2
  g.setLineDash([6, 4])
  if (source)
    for (const { hit, level } of bounces) {
      const strength = Math.min(1, level / LOUD)
      dash(hit, source, 0.15 + 0.35 * strength)
      dash(ear, hit, 0.3 + 0.7 * strength)
    }
  g.setLineDash([])
  // The direct sound: solid, as it is always the loudest path.
  if (source) dash(ear, source, 0.9)

  // The pin: a round head above, a tapering stem down to its tip on the walker.
  g.fillStyle = CHROMA.echogram.pin
  g.beginPath()
  g.moveTo(cx - 2, cy - PIN.stem)
  g.lineTo(cx + 2, cy - PIN.stem)
  g.lineTo(cx + 0.5, cy)
  g.lineTo(cx - 0.5, cy)
  g.fill()
  g.beginPath()
  g.arc(cx, cy - PIN.stem, PIN.head, 0, Math.PI * 2)
  g.fill()
}
