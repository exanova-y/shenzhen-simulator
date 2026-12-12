// Faces for the salvage shacks, drawn on canvases like hardware.ts: scrap is
// read by its surface pattern, not its shape, so a flat box with the right face suffices.
import { RepeatWrapping } from 'three'
import type { CanvasTexture } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { canvas, rgba } from './hardware.ts'

type Pen = CanvasRenderingContext2D
const { corrugated: TIN, fr4: FR4, blue: BLUE, phenolic: OLD, motherboard: MOBO } = CHROMA.salvage
const { crt: CRT, planks: PLANK } = CHROMA.salvage

/** One texture per face for the life of the page; materials in Paint are keyed by texture uuid. */
function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}

/** Seeded so the scrap looks the same on every visit. */
function noise(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number) {
  pen.fillStyle = colour
  pen.fillRect(x, y, w, h)
}
function arc(pen: Pen, x: number, y: number, r: number, from = 0, to = Math.PI * 2) {
  pen.beginPath()
  pen.arc(x, y, r, from, to)
  return pen
}
/** Traces a path through flat x, y pairs. */
function trace(pen: Pen, points: number[]) {
  pen.beginPath()
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1])
  return pen
}
/** A linear gradient with its colours spaced evenly from start to end. */
function ramp(pen: Pen, x0: number, y0: number, x1: number, y1: number, ...colours: string[]) {
  const gradient = pen.createLinearGradient(x0, y0, x1, y1)
  colours.forEach((colour, i) => gradient.addColorStop(i / (colours.length - 1), colour))
  return gradient
}

/** Corrugated galvanised tin: vertical ribs, rust streaks, rivets. wrapS repeats. */
export const corrugated: () => CanvasTexture = once(() => {
  const texture = canvas(256, 256, (pen) => {
    const random = noise(7)
    // 16 ribs over 256 px, each trough to crest to trough, so the tile seams on a trough.
    for (let x = 0; x < 256; x += 16) {
      pen.fillStyle = ramp(pen, x, 0, x + 16, 0, TIN.ribTrough, TIN.ribCrest, TIN.ribTrough)
      pen.fillRect(x, 0, 16, 256)
    }
    // Rust runs down from the fixings at the top; streaks stop short of the side edges to tile.
    for (let streak = 0; streak < 9; streak++) {
      pen.fillStyle = ramp(pen, 0, 0, 0, 256, rgba(TIN.rust, 0.65), rgba(TIN.rust, 0))
      pen.fillRect(8 + random() * 236, 0, 3 + random() * 7, 80 + random() * 170)
    }
    box(pen, rgba(TIN.rustFoot, 0.5), 0, 230, 256, 26)
    for (const y of [12, 236]) for (let x = 14; x < 256; x += 32) box(pen, TIN.rivet, x, y, 4, 4)
  })
  texture.wrapS = RepeatWrapping
  return texture
})

function fr4(pen: Pen) {
  box(pen, FR4.laminate, 0, 0, 320, 240)
  pen.strokeStyle = FR4.trace
  pen.lineWidth = 2
  for (let i = 0; i < 12; i++)
    trace(pen, [130, 70 + i * 8, 90 - (i % 3) * 12, 20 + i * 17, 10, 20 + i * 17]).stroke()
  box(pen, FR4.chip, 130, 60, 90, 90)
  for (let chip = 0; chip < 3; chip++) box(pen, FR4.chip, 240, 30 + chip * 60, 50, 34)
  for (let pin = 0; pin < 24; pin++) box(pen, FR4.pin, 30 + pin * 11, 222, 6, 18)
}

function blue(pen: Pen) {
  box(pen, BLUE.laminate, 0, 0, 320, 240)
  pen.strokeStyle = BLUE.trace
  pen.lineWidth = 1.5
  for (let i = 0; i < 18; i++) {
    const [x, y] = [180 + (i % 5) * 10, 12 + i * 12]
    trace(pen, [0, y, x, y, x + 20, y + 20]).stroke()
  }
  box(pen, BLUE.chip, 200, 40, 80, 60)
  box(pen, BLUE.shield, 210, 130, 70, 70)
  for (let cap = 0; cap < 5; cap++) box(pen, BLUE.capacitor, 30 + cap * 28, 196, 10, 20)
}

function phenolic(pen: Pen) {
  box(pen, OLD.laminate, 0, 0, 320, 240)
  // Hand-taped single-sided boards ran fat curved tracks rather than routed right angles.
  pen.strokeStyle = OLD.trace
  pen.lineWidth = 4
  for (let i = 0; i < 8; i++) arc(pen, 160, 120, 30 + i * 14, i * 0.7, i * 0.7 + 2.2).stroke()
  const random = noise(11)
  for (let part = 0; part < 14; part++) {
    const [x, y] = [20 + random() * 260, 20 + random() * 190]
    pen.fillStyle = part % 3 ? (part % 2 ? OLD.partPale : OLD.partDark) : OLD.partBlue
    if (part % 3) pen.fillRect(x, y, 22, 8)
    else arc(pen, x, y, 12).fill()
  }
  box(pen, OLD.chip, 120, 90, 80, 24)
}

function motherboard(pen: Pen) {
  box(pen, MOBO.laminate, 0, 0, 320, 240)
  for (let slot = 0; slot < 4; slot++) {
    box(pen, slot === 0 ? MOBO.firstSlot : MOBO.slot, 20, 30 + slot * 30, 200, 12)
    box(pen, MOBO.slotBore, 24, 33 + slot * 30, 192, 6)
  }
  box(pen, MOBO.heatsink, 240, 30, 60, 60)
  box(pen, MOBO.shield, 240, 110, 60, 90)
  for (let stick = 0; stick < 2; stick++) box(pen, MOBO.ramStick, 30 + stick * 18, 160, 8, 70)
  box(pen, MOBO.chip, 110, 160, 60, 50)
}

/** Old circuit boards: green FR-4, blue, brown 90s phenolic, a motherboard; 4 : 3 each. */
export const boards: () => CanvasTexture[] = once(() =>
  [fr4, blue, phenolic, motherboard].map((draw) => canvas(320, 240, draw)),
)

/** A dead CRT screen: dark green-grey glass, curved highlight, scan lines; 4 : 3. */
export const crtScreen: () => CanvasTexture = once(() =>
  canvas(320, 240, (pen) => {
    box(pen, CRT.bezel, 0, 0, 320, 240)
    pen.fillStyle = ramp(pen, 0, 12, 0, 228, ...CRT.glass)
    pen.beginPath()
    pen.roundRect(14, 12, 292, 216, 28)
    pen.fill()
    for (let y = 16; y < 226; y += 6) box(pen, rgba(CRT.scanLine, 0.18), 20, y, 280, 2)
    // A bowed highlight, because a CRT face is a section of a sphere.
    pen.strokeStyle = rgba(CRT.highlight, 0.28)
    pen.lineWidth = 10
    arc(pen, 250, 260, 230, Math.PI * 1.08, Math.PI * 1.32).stroke()
  }),
)

/** Board floor: planks with grain; repeats on both axes. */
export const planks: () => CanvasTexture = once(() => {
  const texture = canvas(256, 256, (pen) => {
    const random = noise(3)
    pen.strokeStyle = rgba(PLANK.grain, 0.35)
    for (let y = 0; y < 256; y += 32) {
      box(pen, PLANK.boards[(y / 32) % 4], 0, y, 256, 32)
      // Grain waves with whole periods across the width, so the tile wraps without a seam.
      for (let line = 0; line < 4; line++) {
        const [amp, turns] = [1 + random() * 2, 1 + Math.floor(random() * 3)]
        pen.beginPath()
        for (let x = 0; x <= 256; x += 4)
          pen.lineTo(x, y + 5 + line * 7 + amp * Math.sin(((x / 256) * turns + line * 0.3) * 6.283))
        pen.stroke()
      }
      box(pen, PLANK.seam, 0, y + 30, 256, 2)
      box(pen, PLANK.seam, 20 + ((y * 3) % 216), y, 2, 30)
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
})
