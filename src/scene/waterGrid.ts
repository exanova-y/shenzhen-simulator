import { BufferGeometry, Float32BufferAttribute, ShapeUtils, type Shape, type Vector2 } from 'three'

type Edge = { a: Vector2; b: Vector2; hole: boolean }
const PITCH = 0.4
const FLOOD = 4

function ticks(lo: number, hi: number, step: number, add: (t: number) => void) {
  for (let k = Math.floor(lo / step) + 1; k * step < hi; k++) add(k * step)
}

function at({ a, b }: Edge, y: number) {
  if (y === a.y) return a.x
  if (y === b.y) return b.x
  return a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)
}

// Distance to the nearest bank, limited to the narrow band where waves taper.
function weight(x: number, y: number, edges: Edge[]) {
  const width = 0.55
  let d2 = width ** 2
  for (const { a, b } of edges) {
    if (y < a.y - width || y > b.y + width) continue
    const dx = b.x - a.x,
      dy = b.y - a.y
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
    d2 = Math.min(d2, (x - a.x - t * dx) ** 2 + (y - a.y - t * dy) ** 2)
  }
  return d2 < 1e-12 ? 0 : Math.sqrt(d2) / width
}

/** A horizontal sweep keeps the long, thin ears of the original polygon out of the grid. */
export function waterGrid(shape: Shape): BufferGeometry {
  const { shape: outer, holes } = shape.extractPoints(12)
  const coarse = holes.length > 0 || Math.abs(ShapeUtils.area(outer)) > 50000
  const pitch = coarse ? FLOOD : PITCH
  const edges: Edge[] = []
  const rows = new Map<number, number[]>()
  function event(y: number, x?: number) {
    if (!rows.has(y)) rows.set(y, [])
    if (x !== undefined) rows.get(y)!.push(x)
  }
  for (const [r, ring] of [outer, ...holes].entries()) {
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i],
        q = ring[(i + 1) % ring.length]
      if (p.equals(q)) continue
      const [a, b] = p.y < q.y ? [p, q] : [q, p]
      edges.push({ a, b, hole: r > 0 })
      event(p.y, p.x)
      // Sample sloped end caps in x as well, even if they barely change y.
      const dx = b.x - a.x,
        dy = b.y - a.y
      if (Math.abs(dx) > dy)
        ticks(Math.min(a.x, b.x), Math.max(a.x, b.x), r ? PITCH : pitch, (x) =>
          event(a.y + (dy * (x - a.x)) / dx, x),
        )
    }
  }
  const limits = [...rows.keys()]
  ticks(Math.min(...limits), Math.max(...limits), pitch, (y) => event(y))
  const levels = [...rows.keys()].sort((a, b) => a - b)
  const positions: number[] = [],
    uv: number[] = [],
    normals: number[] = [],
    weights: number[] = [],
    indices: number[] = []
  const cache = new Map<string, number>()
  function vertex(x: number, y: number) {
    // A line crossing x = 0 may interpolate to a tiny nonzero value on a second pass.
    if (Math.abs(x) < 1e-9) x = 0
    const key = Math.fround(x) + ',' + Math.fround(y)
    const known = cache.get(key)
    if (known !== undefined) return known
    const id = weights.length
    cache.set(key, id)
    positions.push(x, y, 0)
    uv.push(x, y)
    normals.push(0, 0, 1)
    weights.push(coarse ? 0 : weight(x, y, edges))
    return id
  }
  function row(l: Edge, r: Edge, y: number) {
    const a = at(l, y),
      b = at(r, y)
    const xs = [a, b, ...rows.get(y)!.filter((x) => x > a && x < b)]
    ticks(a, b, pitch, (x) => xs.push(x))
    return [...new Set(xs.sort((a, b) => a - b).map((x) => vertex(x, y)))]
  }
  function face(a: number, b: number, c: number) {
    if (a !== b && b !== c && c !== a) indices.push(a, b, c)
  }
  // Against a hole, keep the same boundary samples as its dense canal without
  // carrying that fine grid across the entire floodplain.
  function side(edge: Edge, lo: number, hi: number) {
    const ids = [vertex(at(edge, lo), lo)]
    if (edge.hole) ticks(lo, hi, PITCH, (y) => ids.push(vertex(at(edge, y), y)))
    ids.push(vertex(at(edge, hi), hi))
    return ids
  }
  const x = (id: number) => uv[id * 2]
  for (let k = 1; k < levels.length; k++) {
    const lo = levels[k - 1],
      hi = levels[k],
      mid = (lo + hi) / 2
    if (Math.fround(lo) === Math.fround(hi)) continue
    // Even/odd fill preserves holes regardless of winding.
    const active = edges
      .filter(({ a, b }) => a.y < mid && mid < b.y)
      .sort((a, b) => at(a, mid) - at(b, mid))
    for (let n = 0; n < active.length; n += 2) {
      const l = active[n],
        r = active[n + 1]
      const bottom = row(l, r, lo),
        top = row(l, r, hi)
      const left = side(l, lo, hi),
        right = side(r, lo, hi)
      let i = 0,
        j = 0
      while (i + 1 < bottom.length || j + 1 < top.length) {
        // Advance the row that makes the shorter diagonal.
        const lower =
          j + 1 === top.length ||
          (i + 1 < bottom.length &&
            Math.abs(x(bottom[i + 1]) - x(top[j])) <= Math.abs(x(top[j + 1]) - x(bottom[i])))
        const a = bottom[i],
          b = top[j],
          c = lower ? bottom[++i] : top[++j]
        if (a === bottom[0] && b === top[0] && left.length > 2) {
          for (let t = 1; t < left.length; t++) face(left[t - 1], c, left[t])
        } else if (i + 1 === bottom.length && j + 1 === top.length && right.length > 2) {
          for (let t = 1; t < right.length; t++) face(lower ? a : b, right[t - 1], right[t])
        } else face(a, c, b)
      }
    }
  }
  const result = new BufferGeometry()
  result.setAttribute('position', new Float32BufferAttribute(positions, 3))
  result.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  result.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  result.setAttribute('waveWeight', new Float32BufferAttribute(weights, 1))
  result.setIndex(indices)
  return result
}
