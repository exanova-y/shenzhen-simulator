import { CanvasTexture, SRGBColorSpace } from 'three'
import { CELL_PLATE, DANGER, YARDS } from '../street/scrapyard.ts'

const HEI = `'PingFang SC', 'Microsoft YaHei', sans-serif`
const KAI = `'Kaiti SC', 'STKaiti', 'KaiTi', serif`
const cache = new Map<string, CanvasTexture>()

// Seeded so the same shack weathers identically on every load and across HMR.
function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function memo(
  key: string,
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  cache.set(key, texture)
  return texture
}

/** Rust blooms and grime streaks; drawn over the text so the paint reads as sun-faded. */
function weather(c: CanvasRenderingContext2D, seed: number, amount: number) {
  const { width, height } = c.canvas
  const rand = random(seed)
  for (let i = 0; i < 14 * amount; i++) {
    c.fillStyle = `rgba(${110 + rand() * 40}, ${60 + rand() * 20}, 20, ${0.08 + rand() * 0.14})`
    c.beginPath()
    c.arc(rand() * width, rand() * height, 3 + rand() * 18, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 6 * amount; i++) {
    const x = rand() * width
    const grime = c.createLinearGradient(0, 0, 0, height)
    grime.addColorStop(0, 'rgba(40, 30, 20, 0.22)')
    grime.addColorStop(1, 'rgba(40, 30, 20, 0)')
    c.fillStyle = grime
    c.fillRect(x, 0, 2 + rand() * 6, height * (0.4 + rand() * 0.6))
  }
}

/** Door sign of a rooftop salvage shack, 512×128. */
export function shackSign(i: number): CanvasTexture {
  const yard = YARDS[((i % YARDS.length) + YARDS.length) % YARDS.length]
  return memo(`shack:${yard.zh}`, 512, 128, (c) => {
    c.fillStyle = yard.color
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = yard.ink ?? '#ffffff'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold 62px ${HEI}`
    c.fillText(yard.zh, 256, 50, 480)
    c.font = `600 24px system-ui, sans-serif`
    c.fillText(yard.en, 256, 106, 480)
    weather(c, i + 1, 1)
    c.strokeStyle = 'rgba(0, 0, 0, 0.35)'
    c.lineWidth = 6
    c.strokeRect(3, 3, 506, 122)
  })
}

/** Handwritten paper notice taped to the shack, 384×512 (3:4). */
export function notice(i: number): CanvasTexture {
  const yard = YARDS[((i % YARDS.length) + YARDS.length) % YARDS.length]
  return memo(`notice:${yard.zh}`, 384, 512, (c) => {
    c.fillStyle = '#f3ecd8'
    c.fillRect(0, 0, 384, 512)
    weather(c, 97 + i, 0.4)
    c.fillStyle = 'rgba(220, 210, 160, 0.75)' // masking tape at the top corners
    c.save()
    c.translate(40, 22)
    c.rotate(-0.5)
    c.fillRect(-36, -12, 72, 24)
    c.restore()
    c.save()
    c.translate(344, 22)
    c.rotate(0.5)
    c.fillRect(-36, -12, 72, 24)
    c.restore()
    const rand = random(31 + i)
    c.fillStyle = '#d0201a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const words = yard.note.zh.split(' ')
    const size = Math.min(84, 420 / words.length)
    c.font = `bold ${size}px ${KAI}`
    words.forEach((word, row) => {
      c.save()
      // Hand-lettered lines never sit level.
      c.translate(192 + (rand() - 0.5) * 16, 90 + row * size * 1.15)
      c.rotate((rand() - 0.5) * 0.08)
      c.fillText(word, 0, 0, 340)
      c.restore()
    })
    c.font = `22px ${KAI}`
    c.fillStyle = '#333'
    c.fillText(yard.note.en, 192, 478, 350)
  })
}

/** Crate or shelf label, 256×128 (2:1); memoised by text. */
export function label(zh: string, en: string): CanvasTexture {
  return memo(`label:${zh}|${en}`, 256, 128, (c) => {
    c.fillStyle = '#fffdf5'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#212529'
    c.lineWidth = 4
    c.strokeRect(6, 6, 244, 116)
    c.fillStyle = '#212529'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold 52px ${HEI}`
    c.fillText(zh, 128, 52, 228)
    c.font = `600 20px system-ui, sans-serif`
    c.fillText(en, 128, 100, 228)
  })
}

/** Battery cabinet nameplate with a hazard band, 512×256 (2:1). */
export function cellPlate(): CanvasTexture {
  return memo('cell', 512, 256, (c) => {
    c.fillStyle = '#d9dee2'
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#1c3d5a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold 50px ${HEI}`
    c.fillText(CELL_PLATE.zh, 256, 52, 480)
    c.font = `600 24px system-ui, sans-serif`
    c.fillText(CELL_PLATE.en, 256, 100, 480)
    c.fillStyle = '#f5c400'
    c.fillRect(0, 136, 512, 120)
    c.fillStyle = '#111'
    // Stripes stay in the bottom band so they never cross the DANGER lettering.
    for (let x = -120; x < 512; x += 48) {
      c.beginPath()
      c.moveTo(x, 256)
      c.lineTo(x + 24, 256)
      c.lineTo(x + 64, 216)
      c.lineTo(x + 40, 216)
      c.fill()
    }
    c.fillRect(0, 136, 512, 6)
    c.font = `bold 46px ${HEI}`
    c.fillText(DANGER.zh, 256, 168, 480)
    c.font = `bold 20px system-ui, sans-serif`
    c.fillText(DANGER.en, 256, 202, 480)
    c.strokeStyle = '#5c6670'
    c.lineWidth = 6
    c.strokeRect(3, 3, 506, 250)
  })
}
