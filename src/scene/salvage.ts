// Faces for the salvage shacks, drawn on canvases like hardware.ts: scrap is
// read by its surface pattern, not its shape, so a flat box with the right face suffices.
import { RepeatWrapping } from 'three'
import type { CanvasTexture } from 'three'
import { canvas } from './hardware.ts'

type Pen = CanvasRenderingContext2D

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
      pen.fillStyle = ramp(pen, x, 0, x + 16, 0, '#6f7478', '#c3c6c4', '#6f7478')
      pen.fillRect(x, 0, 16, 256)
    }
    // Rust runs down from the fixings at the top; streaks stop short of the side edges to tile.
    for (let streak = 0; streak < 9; streak++) {
      pen.fillStyle = ramp(pen, 0, 0, 0, 256, 'rgba(150,80,45,0.65)', 'rgba(150,80,45,0)')
      pen.fillRect(8 + random() * 236, 0, 3 + random() * 7, 80 + random() * 170)
    }
    box(pen, 'rgba(140,85,50,0.5)', 0, 230, 256, 26)
    for (const y of [12, 236]) for (let x = 14; x < 256; x += 32) box(pen, '#4a4c4f', x, y, 4, 4)
  })
  texture.wrapS = RepeatWrapping
  return texture
})

/** One photovoltaic module face: 6 × 10 cells, silver busbars, aluminium frame; 1 : 1.7. */
export const solarCell: () => CanvasTexture = once(() =>
  canvas(300, 510, (pen) => {
    box(pen, '#a9adb0', 0, 0, 300, 510)
    box(pen, '#15191f', 10, 10, 280, 490)
    const [w, h] = [280 / 6, 490 / 10]
    for (let row = 0; row < 10; row++)
      for (let col = 0; col < 6; col++) {
        const [x, y] = [12 + col * w, 12 + row * h]
        box(pen, (row + col) % 3 ? '#1f2b3d' : '#243246', x, y, w - 4, h - 4)
        // Clipped corners mark monocrystalline wafers.
        pen.fillStyle = '#15191f'
        for (const c of [0, 1, 2, 3])
          arc(pen, x + (c % 2) * (w - 4), y + (c >> 1) * (h - 4), 5).fill()
      }
    for (let col = 0; col < 6; col++)
      for (const f of [0.3, 0.7]) box(pen, '#8d949b', 9 + (col + f) * w, 10, 2, 490)
  }),
)

function fr4(pen: Pen) {
  box(pen, '#2f6a44', 0, 0, 320, 240)
  pen.strokeStyle = '#6aa57d'
  pen.lineWidth = 2
  for (let i = 0; i < 12; i++)
    trace(pen, [130, 70 + i * 8, 90 - (i % 3) * 12, 20 + i * 17, 10, 20 + i * 17]).stroke()
  box(pen, '#1b1c1f', 130, 60, 90, 90)
  for (let chip = 0; chip < 3; chip++) box(pen, '#1b1c1f', 240, 30 + chip * 60, 50, 34)
  for (let pin = 0; pin < 24; pin++) box(pen, '#c8a84e', 30 + pin * 11, 222, 6, 18)
}

function blue(pen: Pen) {
  box(pen, '#2d4f78', 0, 0, 320, 240)
  pen.strokeStyle = '#7d9cc0'
  pen.lineWidth = 1.5
  for (let i = 0; i < 18; i++) {
    const [x, y] = [180 + (i % 5) * 10, 12 + i * 12]
    trace(pen, [0, y, x, y, x + 20, y + 20]).stroke()
  }
  box(pen, '#16171a', 200, 40, 80, 60)
  box(pen, '#b8bcc0', 210, 130, 70, 70)
  for (let cap = 0; cap < 5; cap++) box(pen, '#e4dccb', 30 + cap * 28, 196, 10, 20)
}

function phenolic(pen: Pen) {
  box(pen, '#9a6a3c', 0, 0, 320, 240)
  // Hand-taped single-sided boards ran fat curved tracks rather than routed right angles.
  pen.strokeStyle = '#d8c08a'
  pen.lineWidth = 4
  for (let i = 0; i < 8; i++) arc(pen, 160, 120, 30 + i * 14, i * 0.7, i * 0.7 + 2.2).stroke()
  const random = noise(11)
  for (let part = 0; part < 14; part++) {
    const [x, y] = [20 + random() * 260, 20 + random() * 190]
    pen.fillStyle = part % 3 ? (part % 2 ? '#c9b58a' : '#5e3a2a') : '#3b5f8a'
    if (part % 3) pen.fillRect(x, y, 22, 8)
    else arc(pen, x, y, 12).fill()
  }
  box(pen, '#26221f', 120, 90, 80, 24)
}

function motherboard(pen: Pen) {
  box(pen, '#3a5a3e', 0, 0, 320, 240)
  for (let slot = 0; slot < 4; slot++) {
    box(pen, slot === 0 ? '#5a4a34' : '#e8e2d2', 20, 30 + slot * 30, 200, 12)
    box(pen, '#26272a', 24, 33 + slot * 30, 192, 6)
  }
  box(pen, '#c9ccd0', 240, 30, 60, 60)
  box(pen, '#6b6f74', 240, 110, 60, 90)
  for (let stick = 0; stick < 2; stick++) box(pen, '#26272a', 30 + stick * 18, 160, 8, 70)
  box(pen, '#1b1c1f', 110, 160, 60, 50)
}

/** Old circuit boards: green FR-4, blue, brown 90s phenolic, a motherboard; 4 : 3 each. */
export const boards: () => CanvasTexture[] = once(() =>
  [fr4, blue, phenolic, motherboard].map((draw) => canvas(320, 240, draw)),
)

/** A dead CRT screen: dark green-grey glass, curved highlight, scan lines; 4 : 3. */
export const crtScreen: () => CanvasTexture = once(() =>
  canvas(320, 240, (pen) => {
    box(pen, '#2c2f2d', 0, 0, 320, 240)
    pen.fillStyle = ramp(pen, 0, 12, 0, 228, '#2a302c', '#4b5a52', '#232825')
    pen.beginPath()
    pen.roundRect(14, 12, 292, 216, 28)
    pen.fill()
    for (let y = 16; y < 226; y += 6) box(pen, 'rgba(0,0,0,0.18)', 20, y, 280, 2)
    // A bowed highlight, because a CRT face is a section of a sphere.
    pen.strokeStyle = 'rgba(220,232,224,0.28)'
    pen.lineWidth = 10
    arc(pen, 250, 260, 230, Math.PI * 1.08, Math.PI * 1.32).stroke()
  }),
)

/** Battery cabinet front: grey steel door, louvres, a lightning-bolt hazard triangle; 0.6 : 1. */
export const cabinetFace: () => CanvasTexture = once(() =>
  canvas(240, 400, (pen) => {
    box(pen, '#8c9093', 0, 0, 240, 400)
    box(pen, '#a3a7a9', 10, 10, 220, 380)
    for (let i = 0; i < 16; i++) box(pen, '#55595c', 40, 30 + i * 12 + (i >> 3) * 164, 160, 5)
    box(pen, '#3c3f42', 200, 180, 10, 50)
    pen.fillStyle = '#d9b23a'
    pen.strokeStyle = '#1e1c1a'
    pen.lineWidth = 5
    trace(pen, [120, 140, 170, 230, 70, 230])
    pen.closePath()
    pen.fill()
    pen.stroke()
    pen.fillStyle = '#1e1c1a'
    trace(pen, [126, 165, 106, 198, 120, 198, 112, 222, 136, 188, 122, 188]).fill()
  }),
)

/** Board floor: planks with grain; repeats on both axes. */
export const planks: () => CanvasTexture = once(() => {
  const texture = canvas(256, 256, (pen) => {
    const random = noise(3)
    pen.strokeStyle = 'rgba(70,45,28,0.35)'
    for (let y = 0; y < 256; y += 32) {
      box(pen, ['#9a7350', '#8b6545', '#a57c56', '#93694a'][(y / 32) % 4], 0, y, 256, 32)
      // Grain waves with whole periods across the width, so the tile wraps without a seam.
      for (let line = 0; line < 4; line++) {
        const [amp, turns] = [1 + random() * 2, 1 + Math.floor(random() * 3)]
        pen.beginPath()
        for (let x = 0; x <= 256; x += 4)
          pen.lineTo(x, y + 5 + line * 7 + amp * Math.sin(((x / 256) * turns + line * 0.3) * 6.283))
        pen.stroke()
      }
      box(pen, '#4a3424', 0, y + 30, 256, 2)
      box(pen, '#4a3424', 20 + ((y * 3) % 216), y, 2, 30)
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
})
