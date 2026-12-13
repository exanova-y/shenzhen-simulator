import { ARTIFACTS } from '../chroma/artifacts.ts'
import { RAILGUN } from '../physics/railgunImpulse.ts'

const p = ARTIFACTS.pulse
export const TIP = 78

// Side view drawn on an integer grid. The centre of the flash is (TIP, 0).
export function pulseSprite(ctx: CanvasRenderingContext2D, t: number, target: number) {
  const rect = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const disk = (color: string, x: number, y: number, r: number) => {
    for (let j = -r; j <= r; j++) {
      const d = Math.floor(Math.sqrt(r * r - j * j))
      rect(color, x - d, y + j, 2 * d + 1)
    }
  }
  const power = Math.min(1, Math.max(0, 1 + t / RAILGUN.charge))
  const firing = t >= 0 && t < RAILGUN.beam
  const glow = t < 0 || firing
  const frame = Math.floor(t * 24)
  // Sleeve and curled fingers under the back of the sprite.
  rect(p.ink, -32, 2, 55, 14)
  rect(p.cuff, -32, 3, 43, 10)
  rect(p.steel, -30, 3, 37, 3)
  rect(p.shadow, -32, 12, 43, 2)
  rect(p.silver, 7, 3, 3, 11)
  rect(p.umber, 11, 2, 11, 12)
  rect(p.skin, 11, 3, 9, 9)
  for (let i = 0; i < 3; i++) rect(p.light, 15, 6 + 2 * i, 6 - i, 1)
  // Stepped casing, recessed bands and bright top bevels.
  rect(p.ink, 12, -4, 52, 10)
  rect(p.shadow, 13, -3, 46, 8)
  rect(p.slate, 14, -3, 23, 2)
  rect(p.silver, 16, -3, 14)
  rect(p.steel, 14, 1, 20, 2)
  rect(p.silver, 17, 1, 10)
  rect(p.ink, 28, -8, 30, 16)
  rect(p.ink, 31, -10, 22, 20)
  rect(p.steel, 29, -7, 28, 13)
  rect(p.slate, 31, -9, 21, 3)
  rect(p.silver, 32, -9, 18)
  rect(p.shadow, 31, 4, 21, 5)
  for (let i = 0; i < 3; i++) {
    rect(p.shadow, 29, -5 + 3 * i, 28, 2)
    rect(p.slate, 30, -5 + 3 * i, 26)
  }
  for (const x of [34, 45]) {
    disk(p.ink, x, 0, 7)
    disk(p.steel, x, -1, 6)
    disk(p.silver, x, -1, 5)
    disk(p.slate, x, 0, 5)
    disk(p.shadow, x, 0, 4)
    disk(p.slate, x, 0, 3)
    for (let i = -2; i <= 2; i++) rect(glow && power > 0.5 ? p.ice : p.silver, x + i, -i - 1, 1, 2)
    disk(glow ? p.core : p.steel, x, 0, 1)
  }
  rect(p.ink, 55, -13, 2, 22)
  rect(p.silver, 55, -12, 1, 6)
  rect(p.ink, 57, -9, 15, 18)
  rect(p.steel, 58, -8, 13, 15)
  rect(p.silver, 59, -8, 11)
  for (let i = 0; i < 3; i++) {
    const x = 59 + 4 * i
    rect(p.ink, x, -7, 4, 14)
    rect(p.slate, x, -7, 1, 13)
    rect(glow && power * 3 >= i ? p.ice : p.steel, x + 1, -7, 2, 13)
    rect(glow && power * 3 >= i ? p.core : p.silver, x + 1, -6, 1, 10)
    rect(p.ink, 72 + i * 2, -7 + i * 2, 2, 14 - i * 4)
    rect(p.slate, 72 + i * 2, -6 + i * 2, 2, 11 - i * 4)
    rect(p.silver, 72 + i * 2, -6 + i * 2, 1, 4 - i)
  }
  rect(p.ink, 56, -1, 19, 2)
  rect(p.steel, 57, -1, 15)
  rect(p.light, 12, 1, 5, 3)
  rect(p.skin, 14, 3, 6, 2)

  if (t < 0) {
    const radius = Math.round(1 + 5 * power ** 3)
    disk(p.blue, TIP, 0, radius + 1)
    disk(p.core, TIP, 0, radius)
    for (let i = 0; i < 12; i++) {
      const r = (i * 11 - frame) % 26
      const a = i * 2.4 + t
      if (r < power * 26) rect(i % 2 ? p.ice : p.core, TIP + r * Math.cos(a), r * Math.sin(a), 2, 2)
    }
    return
  }
  const colors = [p.edge, p.blue, p.ice, p.mist, p.core]
  if (firing) {
    // Two elliptical ends and straight horizontal bands give the pulse its cylindrical volume.
    const radius = Math.max(1, Math.round(40 * Math.min(1, (1 - t / RAILGUN.beam) * 3)))
    const start = TIP + Math.round(radius * 0.36)
    const width = Math.max(1, target - start)
    const bands = [p.edge, p.blue, p.halo, p.ice, p.mist, p.core]
    for (let y = -radius; y <= radius; y++) {
      const rim = radius - Math.abs(y)
      const arc = Math.round(0.36 * Math.sqrt(radius ** 2 - y ** 2))
      const shade = rim < 2 ? 0 : rim < 4 ? 1 : rim < 7 ? 2 : rim < 10 ? 3 : rim < 14 ? 4 : 5
      rect(bands[shade], start - arc, y, width + 2 * arc + 1)
      // Moving bands wrap around the cylinder. Keep the white centre uninterrupted.
      for (let x = start + ((frame * 9) % 43); x < target; x += 43) {
        if (rim < 14) rect(p.core, x + arc, y, 2)
      }
      rect(p.halo, target - arc, y, 2)
      if (arc > 2) rect(p.core, target - arc + 2, y, arc * 2 - 3)
    }
    for (let i = 0; i < 10; i++) {
      const x = start + ((frame * 11 + i * 17) % Math.max(1, width - 18))
      const y = (i % 2 ? 1 : -1) * (radius - 4 - (i % 9))
      if (radius > 13) rect(p.core, x, y, 8 + i, 1 + (i % 2))
    }
  }
  // A single radial burst leaves a few square sparks once the beam collapses.
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4
    const radius = 23 + t * (52 + (i % 5) * 15)
    const length = Math.round(24 * (1 - t / 0.55))
    for (let j = 0; j < length; j++)
      rect(
        colors[4 - Math.floor((4 * j) / length)],
        target + (radius + j) * Math.cos(a),
        (radius + j) * Math.sin(a),
        2,
        2,
      )
  }
}
