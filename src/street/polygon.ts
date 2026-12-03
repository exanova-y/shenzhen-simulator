// Plane geometry shared by the frontage and planting generators.
import type { Point } from './types.ts'

/** Positive for counter-clockwise rings. */
export function signedArea(ring: Point[]): number {
  let twice = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    twice += x1 * y2 - x2 * y1
  }
  return twice / 2
}

/** Even–odd ray cast. */
export function contains(ring: Point[], [px, py]: Point): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function distanceToLine(line: Point[], [px, py]: Point): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy))
  }
  return best
}

export interface Station {
  point: Point
  /** unit tangent */
  along: Point
}

/** Evenly spaced stations along a polyline, the first one `offset` metres in. */
export function stations(line: Point[], spacing: number, offset: number): Station[] {
  const result: Station[] = []
  let next = offset
  let travelled = 0
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const length = Math.hypot(bx - ax, by - ay)
    if (length === 0) continue
    const along: Point = [(bx - ax) / length, (by - ay) / length]
    for (; next <= travelled + length; next += spacing) {
      const t = next - travelled
      result.push({ point: [ax + along[0] * t, ay + along[1] * t], along })
    }
    travelled += length
  }
  return result
}

/** Deterministic pseudo-random numbers in [0, 1), so the street looks the same every load. */
export function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
