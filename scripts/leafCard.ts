// One flat card standing in for a curved leaf mesh (scripts/pyrrosia.ts).

/** A leaf vertex: its position, and where it samples the leaf atlas (OBJ convention, v up). */
export interface Sample {
  x: number[]
  u: number
  w: number
}

export interface Card {
  /** four corners, counter-clockwise in UV */
  corners: number[][]
  /** their UVs, glTF convention (v down) */
  uv: number[][]
}

/**
 * Fits position as an affine function of UV by least squares, then evaluates it at
 * the corners of the leaf's UV box, scaled by `grow` about the leaf's centre. The
 * card then shows exactly that leaf's patch of the atlas, lying where the leaf lay.
 * Null if the leaf's UVs are degenerate (all on a line).
 */
export function fitCard(pts: Sample[], grow: number): Card | null {
  const n = pts.length
  const mu = pts.reduce((s, q) => s + q.u, 0) / n
  const mw = pts.reduce((s, q) => s + q.w, 0) / n
  const mx = [0, 1, 2].map((k) => pts.reduce((s, q) => s + q.x[k], 0) / n)
  let [suu, suw, sww] = [0, 0, 0]
  const sxu = [0, 0, 0]
  const sxw = [0, 0, 0]
  for (const q of pts) {
    const [du, dw] = [q.u - mu, q.w - mw]
    suu += du * du
    suw += du * dw
    sww += dw * dw
    for (let k = 0; k < 3; k++) {
      sxu[k] += (q.x[k] - mx[k]) * du
      sxw[k] += (q.x[k] - mx[k]) * dw
    }
  }
  const det = suu * sww - suw * suw
  if (Math.abs(det) < 1e-12) return null
  const b = [0, 1, 2].map((k) => (sxu[k] * sww - sxw[k] * suw) / det)
  const c = [0, 1, 2].map((k) => (sxw[k] * suu - sxu[k] * suw) / det)
  const us = pts.map((q) => q.u)
  const ws = pts.map((q) => q.w)
  const box = [
    [Math.min(...us), Math.min(...ws)],
    [Math.max(...us), Math.min(...ws)],
    [Math.max(...us), Math.max(...ws)],
    [Math.min(...us), Math.max(...ws)],
  ]
  return {
    corners: box.map(([u, w]) =>
      [0, 1, 2].map((k) => mx[k] + grow * (b[k] * (u - mu) + c[k] * (w - mw))),
    ),
    uv: box.map(([u, w]) => [u, 1 - w]),
  }
}

/**
 * A square card lying in the plane of a flat, round part (a floret): the plane from the
 * points' two directions of greatest spread (power iteration on their covariance), the
 * half-width their furthest reach times `grow`. UVs span the unit square.
 */
export function discCard(x: number[][], grow: number): Card {
  const c = [0, 1, 2].map((k) => x.reduce((s, p) => s + p[k], 0) / x.length)
  const d = x.map((p) => p.map((v, k) => v - c[k]))
  const cov = [0, 1, 2].map((i) => [0, 1, 2].map((j) => d.reduce((s, p) => s + p[i] * p[j], 0)))
  const axis = (away: number[] | null) => {
    let e = away ? [away[1], away[2], away[0]] : [1, 0.7, 0.3]
    for (let n = 0; n < 32; n++) {
      e = [0, 1, 2].map((i) => cov[i].reduce((s, v, j) => s + v * e[j], 0))
      if (away) {
        const along = e.reduce((s, v, k) => s + v * away[k], 0)
        e = e.map((v, k) => v - along * away[k])
      }
      const l = Math.hypot(...e) || 1
      e = e.map((v) => v / l)
    }
    return e
  }
  const a = axis(null)
  const b = axis(a)
  const r = grow * Math.max(...d.map((p) => Math.hypot(...p)))
  const corner = (s: number, t: number) => [0, 1, 2].map((k) => c[k] + r * (s * a[k] + t * b[k]))
  return {
    corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
    uv: [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
  }
}
