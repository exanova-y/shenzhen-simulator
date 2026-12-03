// Clipping against the axis-aligned site rectangle centred on the origin.
import type { Point } from '../src/street/types.ts'

interface Edge {
  inside: (p: Point) => boolean
  cross: (a: Point, b: Point) => Point
}

function edges(halfWidth: number, halfLength: number): Edge[] {
  const atX =
    (x: number) =>
    (a: Point, b: Point): Point => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])]
  const atY =
    (y: number) =>
    (a: Point, b: Point): Point => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]
  return [
    { inside: (p) => p[0] >= -halfWidth, cross: atX(-halfWidth) },
    { inside: (p) => p[0] <= halfWidth, cross: atX(halfWidth) },
    { inside: (p) => p[1] >= -halfLength, cross: atY(-halfLength) },
    { inside: (p) => p[1] <= halfLength, cross: atY(halfLength) },
  ]
}

/** Sutherland–Hodgman. Input ring must not repeat its first point. */
export function clipPolygon(ring: Point[], halfWidth: number, halfLength: number): Point[] {
  let output = ring
  for (const edge of edges(halfWidth, halfLength)) {
    const input = output
    output = []
    for (let i = 0; i < input.length; i++) {
      const current = input[i]
      const previous = input[(i + input.length - 1) % input.length]
      if (edge.inside(current)) {
        if (!edge.inside(previous)) output.push(edge.cross(previous, current))
        output.push(current)
      } else if (edge.inside(previous)) {
        output.push(edge.cross(previous, current))
      }
    }
  }
  return output
}

/** A line leaving and re-entering the site yields several runs. */
export function clipPolyline(line: Point[], halfWidth: number, halfLength: number): Point[][] {
  let runs: Point[][] = [line]
  for (const edge of edges(halfWidth, halfLength)) {
    const next: Point[][] = []
    for (const run of runs) {
      let open: Point[] = []
      for (let i = 0; i < run.length; i++) {
        const current = run[i]
        const previous = run[i - 1]
        if (edge.inside(current)) {
          if (previous && !edge.inside(previous)) open.push(edge.cross(previous, current))
          open.push(current)
        } else if (previous && edge.inside(previous)) {
          open.push(edge.cross(previous, current))
          next.push(open)
          open = []
        }
      }
      if (open.length > 1) next.push(open)
    }
    runs = next
  }
  return runs.filter((run) => run.length > 1)
}

export function area(ring: Point[]): number {
  let twice = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    twice += x1 * y2 - x2 * y1
  }
  return Math.abs(twice) / 2
}
