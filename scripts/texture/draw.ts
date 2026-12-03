// SVG drawing helpers for seamless, hand-inked tiles.
import { seeded } from '../../src/street/polygon.ts'

/** Every texture is a square of this many pixels and repeats in both directions. */
export const SIZE = 1024
export const INK = '#1a1512'

export type Random = () => number
export const random = (seed: number): Random => seeded(seed)
export const pick = <T>(rand: Random, items: readonly T[]): T =>
  items[Math.floor(rand() * items.length)]

const n = (value: number) => Math.round(value * 10) / 10

/**
 * A line across the whole tile that wavers like a pen stroke. The waver uses
 * whole numbers of sine periods, so the stroke meets itself at the tile seam.
 */
export function waver(rand: Random, at: number, vertical: boolean, amplitude = 2.5): string {
  const cycles = 1 + Math.floor(rand() * 3)
  const phase = rand() * Math.PI * 2
  const points: string[] = []
  for (let t = 0; t <= SIZE; t += 32) {
    const offset = at + amplitude * Math.sin((2 * Math.PI * cycles * t) / SIZE + phase)
    points.push(vertical ? `${n(offset)},${t}` : `${t},${n(offset)}`)
  }
  return `M${points.join('L')}`
}

export function stroke(d: string, width: number, opacity: number, color = INK): string {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`
}

export function rect(x: number, y: number, w: number, h: number, fill: string): string {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`
}

// Larger than any motif's radius.
const REACH = 160

/** Tile shifts under which a motif at this coordinate is still (partly) visible. */
function shifts(at: number): number[] {
  return [0, ...(at < REACH ? [SIZE] : []), ...(at > SIZE - REACH ? [-SIZE] : [])]
}

/**
 * Scatters `count` motifs. One that crosses an edge is drawn again on the
 * opposite side, which is what makes the tile repeat without a seam.
 */
export function scatter(rand: Random, count: number, motif: (rand: Random) => string): string {
  const parts: string[] = []
  for (let i = 0; i < count; i++) {
    const x = rand() * SIZE
    const y = rand() * SIZE
    const turn = n(rand() * 360)
    const body = motif(rand)
    for (const dx of shifts(x)) {
      for (const dy of shifts(y)) {
        parts.push(
          `<g transform="translate(${n(x + dx)} ${n(y + dy)}) rotate(${turn})">${body}</g>`,
        )
      }
    }
  }
  return parts.join('')
}

/** `background` may be 'none' for a tile that is laid over another. */
export function svg(background: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    (background === 'none' ? '' : rect(0, 0, SIZE, SIZE, background)) +
    body +
    `</svg>\n`
  )
}
