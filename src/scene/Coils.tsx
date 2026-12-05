import { CylinderGeometry, IcosahedronGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Paint } from '../rendering/Paint.tsx'

// Both styles are built round a unit skull at the origin, facing +x, like
// the hair models, so the caller fits them to a head the same way.

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
// Evenly spread points on a sphere, keeping those over the crown, sides and
// back: the face is left clear.
const TUFTS = Array.from({ length: 40 }, (_, i) => {
  const z = 1 - (2 * (i + 0.5)) / 40
  const ring = Math.sqrt(1 - z * z)
  return [ring * Math.cos(i * GOLDEN), ring * Math.sin(i * GOLDEN), z] as const
}).filter(([x, , z]) => z > -0.45 && x < 0.75 - z * 0.3)

const CROWN: [number, number, number] = [-0.15, 0, 0.3]

// Each style is welded into one geometry, shared by everyone who wears it:
// forty tufts drawn one by one cost forty draw calls a head.
const AFRO = mergeGeometries([
  new IcosahedronGeometry(1.12, 2),
  ...TUFTS.map(([x, y, z]) =>
    new IcosahedronGeometry(0.36, 1).translate(x * 1.12, y * 1.12, z * 1.12),
  ),
])

/** A big round afro: one mass, with tufts over it for a ragged outline. */
export function Afro({ color }: { color: string }) {
  return (
    <mesh geometry={AFRO} position={[-0.2, 0, 0.5]} castShadow>
      <Paint color={color} />
    </mesh>
  )
}

// Locks hang from the temples round the back of the head; 0 is the face.
const LOCKS = Array.from({ length: 13 }, (_, i) => {
  const angle = (70 + (i * 220) / 12) * (Math.PI / 180)
  return { angle, length: 1.5 + 0.35 * ((i * 7) % 3) }
})

const DREADLOCKS = mergeGeometries([
  new IcosahedronGeometry(1.05, 2).translate(...CROWN),
  ...LOCKS.map(({ angle, length }) =>
    // Cylinders are built along y and indexed; the cap is neither.
    new CylinderGeometry(0.13, 0.11, length, 6)
      .toNonIndexed()
      .rotateX(Math.PI / 2)
      .translate(CROWN[0] + Math.cos(angle) * 1.02, Math.sin(angle) * 1.02, 0.55 - length / 2),
  ),
])

/** Dreadlocks: a cap over the crown and a curtain of thick locks. */
export function Dreadlocks({ color }: { color: string }) {
  return (
    <mesh geometry={DREADLOCKS} castShadow>
      <Paint color={color} />
    </mesh>
  )
}
