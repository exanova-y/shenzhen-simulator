// Sets of intervals on a line, and where a line crosses a set of polygons.
import type { Point } from './types.ts'

export type Span = [number, number]

const FAR = 1e4

/** Sorted, non-overlapping, without empty spans. */
export function merge(spans: Span[]): Span[] {
  const sorted = spans.filter(([a, b]) => b > a).toSorted((p, q) => p[0] - q[0])
  const out: Span[] = []
  for (const [a, b] of sorted) {
    const last = out.at(-1)
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else out.push([a, b])
  }
  return out
}

export function intersect(a: Span[], b: Span[]): Span[] {
  const out: Span[] = []
  for (const [a0, a1] of a)
    for (const [b0, b1] of b)
      if (Math.min(a1, b1) > Math.max(a0, b0)) out.push([Math.max(a0, b0), Math.min(a1, b1)])
  return merge(out)
}

export function complement(spans: Span[]): Span[] {
  const out: Span[] = []
  let from = -FAR
  for (const [a, b] of merge(spans)) {
    out.push([from, a])
    from = b
  }
  out.push([from, FAR])
  return merge(out)
}

/**
 * Where the line y = `at` runs inside any of the rings (even–odd rule), as
 * spans of x: a scanline, as a rasteriser fills a polygon.
 */
export function scan(rings: Point[][], at: number): Span[] {
  const spans: Span[] = []
  for (const ring of rings) {
    const cuts: number[] = []
    ring.forEach(([x0, y0], i) => {
      const [x1, y1] = ring[(i + 1) % ring.length]
      if (y0 <= at !== y1 <= at) cuts.push(x0 + ((at - y0) / (y1 - y0)) * (x1 - x0))
    })
    cuts.sort((p, q) => p - q)
    for (let i = 0; i + 1 < cuts.length; i += 2) spans.push([cuts[i], cuts[i + 1]])
  }
  return merge(spans)
}
