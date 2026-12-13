// The auspicious cloud (xiangyun) painted on a canvas: a row of round lobes on a flat base,
// a tapering tail that ends in a curl, a gilt wash showing underneath, each lobe wound into a
// spiral. Lobes and tail are circles; filling their union in the rim colour a little larger and
// then in white at true size leaves the outline only where the union's edge is.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

const HUE = CHROMA.XIANGYUN
const [W, H] = [1024, 512]
const RIM = 10 // px of periwinkle round the white body
const WASH = [16, 24] // px the gilt underlayer is shifted down and right

type Disc = [x: number, y: number, r: number]

/** A seeded uniform in [0, 1): mulberry32, so each variant is the same cloud every load. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Lobes swelling to the middle, the base under them, and the tail trailing left. */
function silhouette(rand: () => number): { lobes: Disc[]; tail: Disc[]; base: Disc[] } {
  const n = 4 + Math.floor(rand() * 3)
  const lobes = Array.from({ length: n }, (_, i): Disc => {
    const u = i / (n - 1)
    const swell = Math.sin(Math.PI * (0.15 + 0.7 * u))
    return [
      W * (0.36 + 0.5 * u),
      H * (0.5 - 0.12 * swell + 0.05 * rand()),
      55 + 70 * swell * (0.8 + 0.4 * rand()),
    ]
  })
  const base = Array.from({ length: 12 }, (_, i): Disc => [W * (0.32 + 0.055 * i), H * 0.66, 52])
  const sway = 0.5 + rand()
  const tail = Array.from({ length: 28 }, (_, i): Disc => {
    const u = i / 27
    return [
      W * (0.33 - 0.27 * u),
      H * (0.64 + 0.1 * Math.sin(Math.PI * sway * u)),
      48 * (1 - u) + 7,
    ]
  })
  return { lobes, tail, base }
}

function discs(ctx: CanvasRenderingContext2D, all: Disc[], grow: number, dx = 0, dy = 0) {
  ctx.beginPath()
  for (const [x, y, r] of all) {
    ctx.moveTo(x + dx + r + grow, y + dy)
    ctx.arc(x + dx, y + dy, r + grow, 0, Math.PI * 2)
  }
  ctx.fill()
}

/** An Archimedean spiral wound inward from radius `r` at (x, y), `turns` round. */
function spiral(ctx: CanvasRenderingContext2D, [x, y, r]: Disc, turns: number, sense: number) {
  ctx.beginPath()
  const steps = 90
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const angle = sense * (Math.PI * 2 * turns * u - Math.PI / 2)
    const radius = r * (1 - 0.85 * u)
    ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle))
  }
  ctx.stroke()
}

/** One variant of the cloud, as a texture whose alpha is the cloud's shape. */
export function xiangyun(seed: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [W, H]
  const ctx = canvas.getContext('2d')!
  const rand = random(seed)
  const { lobes, tail, base } = silhouette(rand)
  const all = [...lobes, ...base, ...tail]

  ctx.fillStyle = HUE.ochre
  discs(ctx, base, 4, WASH[0] + 20, WASH[1] + 6)
  ctx.fillStyle = HUE.gilt
  discs(ctx, all, 0, WASH[0], WASH[1])
  ctx.fillStyle = HUE.rim
  discs(ctx, all, RIM)
  ctx.fillStyle = HUE.body
  discs(ctx, all, 0)

  // Fine lines combed along the body, as the painting's brush leaves them, kept inside it.
  ctx.save()
  ctx.beginPath()
  for (const [x, y, r] of all) {
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, Math.PI * 2)
  }
  ctx.clip()
  ctx.strokeStyle = HUE.vein
  ctx.lineWidth = 4
  for (let k = 0; k < 7; k++) {
    ctx.beginPath()
    const y0 = H * (0.6 + 0.035 * k)
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y0 + 10 * Math.sin(x / 70 + k * 0.6))
    ctx.stroke()
  }
  ctx.restore()

  ctx.lineCap = 'round'
  lobes.forEach(([x, y, r], i) => {
    const sense = i % 2 ? 1 : -1
    const curl: Disc = [x, y - r * 0.1, r * 0.72]
    ctx.strokeStyle = HUE.curl
    ctx.lineWidth = 9
    spiral(ctx, curl, 1.6, sense)
    ctx.strokeStyle = HUE.vein
    ctx.lineWidth = 5
    spiral(ctx, [curl[0], curl[1], curl[2] * 0.82], 1.4, sense)
  })
  const [tx, ty, tr] = tail[tail.length - 1]
  ctx.strokeStyle = HUE.curl
  ctx.lineWidth = 7
  spiral(ctx, [tx + 4, ty, tr + 22], 1.3, 1)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
