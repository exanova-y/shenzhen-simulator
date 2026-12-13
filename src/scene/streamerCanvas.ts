// A streamer cloud painted on a canvas: the long wisps of INLEE's "東方" that sweep between the
// lobed xiangyun. The body is a union of discs strung along a swaying centreline, swelling from a
// needle tail to a rounded head that hooks into a curl. Filled like the xiangyun (rim a little
// larger, then the body at true size) so the outline only falls on the union's edge; the body is a
// gradient tail to head, and brush lines are combed along it.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

const HUE = CHROMA.STREAMERS
const [W, H] = [2048, 512]
const RIM = 7 // px of rice-white round the coloured body
const SAMPLES = 160

export type StreamerKind = 'thin' | 'broad'

/** thickness: the body's greatest half-width in px; sway: the centreline's swing in px. */
const SHAPES: Record<StreamerKind, { thickness: number; sway: number; combs: number }> = {
  thin: { thickness: 34, sway: 70, combs: 3 },
  broad: { thickness: 92, sway: 55, combs: 7 },
}

type Disc = [x: number, y: number, r: number]

/** The centreline at u ∈ [0, 1], tail (left) to head (right), and its half-width there. */
function spine(u: number, { thickness, sway }: (typeof SHAPES)[StreamerKind]): Disc {
  const x = W * (0.03 + 0.85 * u)
  const y = H * 0.55 - sway * Math.sin(Math.PI * 1.4 * u + 0.3)
  // Needle-thin at the tail, fullest two-thirds along, still round at the head.
  const r = thickness * (0.08 + 0.92 * Math.pow(Math.sin(Math.PI * (0.05 + 0.75 * u)), 1.4))
  return [x, y, r]
}

function discs(ctx: CanvasRenderingContext2D, all: Disc[], grow: number) {
  ctx.beginPath()
  for (const [x, y, r] of all) {
    ctx.moveTo(x + r + grow, y)
    ctx.arc(x, y, r + grow, 0, Math.PI * 2)
  }
  ctx.fill()
}

/** The hook at the head: a disc chain wound back on itself, shrinking as it curls in. */
function hook([x, y, r]: Disc): Disc[] {
  return Array.from({ length: 40 }, (_, i): Disc => {
    const u = i / 39
    const angle = Math.PI * (0.5 - 1.6 * u)
    const radius = r * 1.1 * (1 - 0.55 * u)
    return [
      x + radius * Math.cos(angle),
      y - r * 0.9 + radius * Math.sin(angle),
      r * (0.55 - 0.4 * u),
    ]
  })
}

/** One streamer, as a texture whose alpha is its shape. Square-cornered at W:H = 4:1. */
export function streamer(kind: StreamerKind): CanvasTexture {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [W, H]
  const ctx = canvas.getContext('2d')!
  const shape = SHAPES[kind]
  const body = Array.from({ length: SAMPLES }, (_, i) => spine(i / (SAMPLES - 1), shape))
  const all = [...body, ...hook(body[body.length - 1])]

  ctx.fillStyle = HUE.rim
  discs(ctx, all, RIM)
  const gradient = ctx.createLinearGradient(W * 0.03, 0, W * 0.95, 0)
  HUE[kind].forEach((hue, i, stops) => gradient.addColorStop(i / (stops.length - 1), hue))
  ctx.fillStyle = gradient
  discs(ctx, all, 0)

  // Brush lines along the body at fixed fractions of its half-width, kept inside it.
  ctx.save()
  ctx.beginPath()
  for (const [x, y, r] of all) {
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, Math.PI * 2)
  }
  ctx.clip()
  ctx.strokeStyle = HUE.comb
  ctx.globalAlpha = 0.6
  ctx.lineCap = 'round'
  for (let k = 0; k < shape.combs; k++) {
    const f = ((k + 0.5) / shape.combs) * 1.6 - 0.8
    ctx.lineWidth = 2 + 2 * (1 - Math.abs(f))
    ctx.beginPath()
    body.forEach(([x, y, r]) => ctx.lineTo(x, y + f * r))
    ctx.stroke()
  }
  ctx.restore()

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
