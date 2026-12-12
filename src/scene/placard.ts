import { CanvasTexture, SRGBColorSpace } from 'three'
import { YARDS } from '../street/scrapyard.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { rgb, rgba } from './hardware.ts'

const INK = CHROMA.placard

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
  const [r, g, b] = rgb(INK.rust)
  for (let i = 0; i < 14 * amount; i++) {
    c.fillStyle = `rgba(${r + rand() * 40}, ${g + rand() * 20}, ${b}, ${0.08 + rand() * 0.14})`
    c.beginPath()
    c.arc(rand() * width, rand() * height, 3 + rand() * 18, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 6 * amount; i++) {
    const x = rand() * width
    const grime = c.createLinearGradient(0, 0, 0, height)
    grime.addColorStop(0, rgba(INK.grime, 0.22))
    grime.addColorStop(1, rgba(INK.grime, 0))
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
    c.fillStyle = yard.ink ?? INK.signInk
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold 62px ${HEI}`
    c.fillText(yard.zh, 256, 50, 480)
    c.font = `600 24px system-ui, sans-serif`
    c.fillText(yard.en, 256, 106, 480)
    weather(c, i + 1, 1)
    c.strokeStyle = rgba(INK.signEdge, 0.35)
    c.lineWidth = 6
    c.strokeRect(3, 3, 506, 122)
  })
}

/** Handwritten paper notice taped to the shack, 384×512 (3:4). */
export function notice(i: number): CanvasTexture {
  const yard = YARDS[((i % YARDS.length) + YARDS.length) % YARDS.length]
  return memo(`notice:${yard.zh}`, 384, 512, (c) => {
    c.fillStyle = INK.paper
    c.fillRect(0, 0, 384, 512)
    weather(c, 97 + i, 0.4)
    c.fillStyle = rgba(INK.tape, 0.75) // masking tape at the top corners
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
    c.fillStyle = INK.noticeRed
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
    c.fillStyle = INK.noticeEnglish
    c.fillText(yard.note.en, 192, 478, 350)
  })
}

/** Crate or shelf label, 256×128 (2:1); memoised by text. */
export function label(zh: string, en: string): CanvasTexture {
  return memo(`label:${zh}|${en}`, 256, 128, (c) => {
    c.fillStyle = INK.labelCard
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = INK.labelInk
    c.lineWidth = 4
    c.strokeRect(6, 6, 244, 116)
    c.fillStyle = INK.labelInk
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold 52px ${HEI}`
    c.fillText(zh, 128, 52, 228)
    c.font = `600 20px system-ui, sans-serif`
    c.fillText(en, 128, 100, 228)
  })
}
