import { Paint } from './Paint.tsx'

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

/** A big round afro: one mass, with tufts over it for a ragged outline. */
export function Afro({ color }: { color: string }) {
  return (
    <group position={[-0.2, 0, 0.5]}>
      <mesh castShadow>
        <icosahedronGeometry args={[1.12, 2]} />
        <Paint color={color} />
      </mesh>
      {TUFTS.map(([x, y, z], i) => (
        <mesh key={i} position={[x * 1.12, y * 1.12, z * 1.12]}>
          <icosahedronGeometry args={[0.36, 1]} />
          <Paint color={color} />
        </mesh>
      ))}
    </group>
  )
}

// Locks hang from the temples round the back of the head; 0 is the face.
const LOCKS = Array.from({ length: 13 }, (_, i) => {
  const angle = (70 + (i * 220) / 12) * (Math.PI / 180)
  return { angle, length: 1.5 + 0.35 * ((i * 7) % 3) }
})

/** Dreadlocks: a cap over the crown and a curtain of thick locks. */
export function Dreadlocks({ color }: { color: string }) {
  return (
    <>
      <mesh position={CROWN} castShadow>
        <icosahedronGeometry args={[1.05, 2]} />
        <Paint color={color} />
      </mesh>
      {LOCKS.map(({ angle, length }) => (
        <mesh
          key={angle}
          position={[CROWN[0] + Math.cos(angle) * 1.02, Math.sin(angle) * 1.02, 0.55 - length / 2]}
          rotation-x={Math.PI / 2}
        >
          <cylinderGeometry args={[0.13, 0.11, length, 6]} />
          <Paint color={color} />
        </mesh>
      ))}
    </>
  )
}
