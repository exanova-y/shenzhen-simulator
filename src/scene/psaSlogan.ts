// The civic board's face, drawn on a canvas: two slogans over a smiling family of five.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { SIGN } from '../street/psa.ts'
import { CHROMA } from '../chroma/gamut.ts'

const HEI = `'PingFang SC', 'Microsoft YaHei', sans-serif`
const { red: RED, gold: GOLD, cream: CREAM } = CHROMA.psaSlogan
const BROWN = CHROMA.psaSlogan.brown // the family, in warm brown on the cream panel
export const ASPECT = 4 / 3 // height over width
const W = 768
const H = W * ASPECT

interface Figure {
  x: number
  /** head height above the ground line, in pixels */
  tall: number
  dress?: boolean
}

// Grandmother, father, mother, a daughter and a small son, left to right: three generations,
// as these boards usually show.
const FAMILY: Figure[] = [
  { x: 125, tall: 280, dress: true },
  { x: 255, tall: 330 },
  { x: 395, tall: 300, dress: true },
  { x: 520, tall: 215, dress: true },
  { x: 630, tall: 170 },
]
const GROUND = 940 // pixels down the board

/** A pictogram person: a round smiling head over a trunk or a dress, on two legs. */
function person(c: CanvasRenderingContext2D, { x, tall, dress }: Figure): void {
  const head = tall * 0.15
  const top = GROUND - tall
  const neck = top + head * 2.2
  const hip = GROUND - tall * 0.42
  c.fillStyle = BROWN
  c.beginPath()
  c.arc(x, top + head, head, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  if (dress) {
    c.moveTo(x - head * 0.6, neck)
    c.lineTo(x + head * 0.6, neck)
    c.lineTo(x + head * 1.3, hip + head * 0.6)
    c.lineTo(x - head * 1.3, hip + head * 0.6)
  } else c.roundRect(x - head * 0.85, neck, head * 1.7, hip - neck, head * 0.5)
  c.fill()
  c.lineCap = 'round'
  c.strokeStyle = BROWN
  c.lineWidth = head * 0.55
  for (const side of [-1, 1]) {
    c.beginPath()
    c.moveTo(x + side * head * 0.45, hip)
    c.lineTo(x + side * head * 0.5, GROUND)
    c.stroke()
  }
  // The face, cut out of the head in the board's cream: two dots and a wide smile.
  c.fillStyle = CREAM
  c.strokeStyle = CREAM
  c.lineWidth = Math.max(3, head * 0.12)
  for (const side of [-1, 1]) {
    c.beginPath()
    c.arc(x + side * head * 0.35, top + head * 0.85, head * 0.11, 0, Math.PI * 2)
    c.fill()
  }
  c.beginPath()
  c.arc(x, top + head * 1.1, head * 0.45, 0.15 * Math.PI, 0.85 * Math.PI)
  c.stroke()
}

/** Arms from each shoulder to the next person's: the family holds hands. */
function hands(c: CanvasRenderingContext2D): void {
  c.strokeStyle = BROWN
  c.lineCap = 'round'
  for (let i = 0; i < FAMILY.length - 1; i++) {
    const [a, b] = [FAMILY[i], FAMILY[i + 1]]
    const shoulder = (f: Figure) => GROUND - f.tall + f.tall * 0.15 * 2.5
    const low = Math.max(shoulder(a), shoulder(b)) + 40
    c.lineWidth = Math.min(a.tall, b.tall) * 0.07
    c.beginPath()
    c.moveTo(a.x, shoulder(a))
    c.quadraticCurveTo((a.x + b.x) / 2, low, b.x, shoulder(b))
    c.stroke()
  }
}

let made: CanvasTexture | null = null

/** The board's face, drawn once and shared by both sides. */
export function proclamation(): CanvasTexture {
  if (made) return made
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.fillStyle = RED
  c.fillRect(0, 0, W, H)
  c.strokeStyle = GOLD
  c.lineWidth = 10
  c.strokeRect(22, 22, W - 44, H - 44)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  SIGN.forEach(({ zh, en }, i) => {
    const y = 120 + i * 200
    c.fillStyle = GOLD
    c.font = `900 ${i === 0 ? 118 : 96}px ${HEI}`
    c.fillText(zh, W / 2, y, W - 90)
    c.fillStyle = CREAM
    c.font = `600 40px system-ui, sans-serif`
    c.fillText(en, W / 2, y + 82, W - 90)
  })
  c.fillStyle = CREAM
  c.beginPath()
  c.roundRect(48, 520, W - 96, H - 568, 24)
  c.fill()
  hands(c)
  for (const figure of FAMILY) person(c, figure)
  made = new CanvasTexture(canvas)
  made.colorSpace = SRGBColorSpace
  made.anisotropy = 8
  return made
}
