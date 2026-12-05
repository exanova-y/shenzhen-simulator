import { IcosahedronGeometry } from 'three'
import type { BufferGeometry } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { HEAD } from './figure.ts'

/** How far outside the skin hair must sit, as a share of the head's radii. */
export const PROUD = 1.02

/**
 * Where a point lies against the head, in the body's frame: below 1 inside the
 * skull, 1 on the skin, above 1 outside. The head is the ellipsoid in figure.ts.
 */
export function depth([x, y, z]: [number, number, number]): number {
  const [rx, ry, rz] = HEAD.radii
  return Math.hypot(x / rx, y / ry, (z - HEAD.height) / rz)
}

/**
 * A full beard as a ball shrink-wrapped onto the jaw: every vertex the ball
 * would sink into the head is pushed straight out from the head's centre to
 * just above the skin. The beard then hugs the chin and jaw instead of
 * vanishing into them, and none of it is inside the head.
 */
export function beard(
  centre: [number, number, number],
  radii: [number, number, number],
): BufferGeometry {
  // Shared corners merged first, so the pushed-out surface keeps smooth normals.
  const ball = new IcosahedronGeometry(1, 3)
  ball.deleteAttribute('normal')
  ball.deleteAttribute('uv')
  const geometry = mergeVertices(ball)
  ball.dispose()
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const p: [number, number, number] = [
      centre[0] + position.getX(i) * radii[0],
      centre[1] + position.getY(i) * radii[1],
      centre[2] + position.getZ(i) * radii[2],
    ]
    const d = depth(p)
    if (d < PROUD) {
      // Radially in the head's own scaled space, so the push follows the ellipsoid.
      const k = PROUD / Math.max(d, 1e-6)
      p[0] *= k
      p[1] *= k
      p[2] = HEAD.height + (p[2] - HEAD.height) * k
    }
    position.setXYZ(i, ...p)
  }
  geometry.computeVertexNormals()
  return geometry
}

/**
 * The sidelocks start at the temple, just under the brim, and hang straight. The
 * head is widest at its centre height and narrows below, so a lock that clears
 * it at the top, `x` forward of the head's centre, clears it all the way down.
 */
export const LOCK = (() => {
  const x = 0.14
  const top = HEAD.height + 0.04
  const radius = 0.04
  const [rx, ry, rz] = HEAD.radii
  const half = ry * Math.sqrt(1 - (x / rx) ** 2 - ((top - HEAD.height) / rz) ** 2)
  // The icosahedron's corners lie on the ellipsoid; a centimetre keeps the lock off them.
  return { x, top, radius, length: 0.32, out: half + radius + 0.01 }
})()
