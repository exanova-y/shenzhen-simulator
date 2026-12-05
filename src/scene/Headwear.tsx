import type { Headwear as Worn } from '../street/looks.ts'
import { Cap } from './Cap.tsx'
import { HEAD } from './figure.ts'
import { Paint } from './Paint.tsx'

// Cylinders and sphere poles are built along y; the figure's up is z and its face +x.
const UPRIGHT = Math.PI / 2
const FACING = -Math.PI / 2
// Cloth sits a little off the skin all round.
const FIT = 1.08
// The face opening: its half-angle, and how far its middle is tipped below the
// nose, in radians. A hijab frames the face (about 52° round the nose). A
// keffiyeh's opening is wider and tipped down, so the cloth covers the crown
// and forehead and leaves the face and chin clear.
const OPENING = { hijab: { angle: 0.9, tip: 0 }, keffiyeh: { angle: 1.2, tip: 0.5 } }
// The wrap of a turban: a bulb over the crown, its lower edge above the brows.
const BULB = { rise: 0.36, radii: [0.42, 0.47, 0.24] as const }
const BAND = { rise: 0.3, radius: 0.37, tube: 0.085, tilt: 0.3 }
// A keffiyeh's cloth hangs from the temples to the shoulders, open at the
// front for a third of the way round, and is held by a doubled black cord. Its top
// meets the crown's shell exactly, so cloth and cap read as one piece; it then
// flares by FLARE to clear the shoulders.
const FALL = { top: 1.3, bottom: 0.74, flare: 1.08, gap: (Math.PI * 2) / 3 }
const AGAL = { heights: [0.25, 0.3], tube: 0.028, color: '#17171a' }
// A yarmulke sits on the hair at the back of the crown.
const KIPPAH = { fit: 1.34, reach: 0.5, tilt: -0.1 }

const fitted = (fit: number) => HEAD.radii.map((r) => r * fit) as [number, number, number]

/** How far round the fitted shell reaches at `rise` above the head's centre, as a share of its widest girth. */
const girth = (rise: number) => Math.sqrt(1 - (rise / (HEAD.radii[2] * FIT)) ** 2)

/** A shell round the head, missing a cap in front so the face shows. */
function Wrap({ opening, color }: { opening: { angle: number; tip: number }; color: string }) {
  const { angle, tip } = opening
  return (
    <group position={[0, 0, HEAD.height]} scale={fitted(FIT)}>
      {/* The missing cap is round the sphere's pole; the pole is turned to the
          face, then tipped down (a positive turn about y tips the face down). */}
      <group rotation-y={tip}>
        <mesh rotation-z={FACING} castShadow>
          <sphereGeometry args={[1, 28, 18, 0, Math.PI * 2, angle, Math.PI - angle]} />
          <Paint color={color} />
        </mesh>
      </group>
    </group>
  )
}

/** A bulb over the crown with two bands crossing above the forehead: the fold a wound cloth makes. */
function Turban({ color }: { color: string }) {
  return (
    <group position={[0, 0, HEAD.height]}>
      <mesh position={[0, 0, BULB.rise]} scale={BULB.radii} castShadow>
        <icosahedronGeometry args={[1, 3]} />
        <Paint color={color} />
      </mesh>
      {[-1, 1].map((side) => (
        // Tilted opposite ways about the nose-to-nape axis, so they cross at the forehead.
        <mesh key={side} position={[0, 0, BAND.rise]} rotation-x={side * BAND.tilt}>
          <torusGeometry args={[BAND.radius, BAND.tube, 8, 24]} />
          <Paint color={color} />
        </mesh>
      ))}
    </group>
  )
}

/** A cloth over the crown that falls to the shoulders behind and beside the face, under a black cord. */
function Keffiyeh({ color }: { color: string }) {
  const height = FALL.top - FALL.bottom
  // A cylinder's angle 0 lies along its local z, which the quarter turn sends
  // to -y; the face (+x) is a quarter turn on. The gap is centred there.
  const start = Math.PI / 2 + FALL.gap / 2
  // Side to side it matches the shell; squeezed front to back by the head's own proportion.
  const top = HEAD.radii[1] * FIT * girth(FALL.top - HEAD.height)
  const squeeze = HEAD.radii[0] / HEAD.radii[1]
  return (
    <>
      <Wrap opening={OPENING.keffiyeh} color={color} />
      <mesh
        position={[0, 0, (FALL.top + FALL.bottom) / 2]}
        rotation-x={UPRIGHT}
        scale={[squeeze, 1, 1]}
        castShadow
      >
        <cylinderGeometry
          args={[top, top * FALL.flare, height, 20, 1, true, start, Math.PI * 2 - FALL.gap]}
        />
        {/* Seen from in front as well as behind: an open cloth has two faces. */}
        <Paint color={color} doubleSided />
      </mesh>
      {AGAL.heights.map((rise) => {
        // The cord lies on the cloth, so it follows the head's girth at its height.
        const round = girth(rise) * FIT
        return (
          <mesh
            key={rise}
            position={[0, 0, HEAD.height + rise]}
            scale={[HEAD.radii[0] * round, HEAD.radii[1] * round, 1]}
          >
            <torusGeometry args={[1, AGAL.tube, 6, 24]} />
            <Paint color={AGAL.color} />
          </mesh>
        )
      })}
    </>
  )
}

/** A small round cap on the back of the crown, over the hair. */
function Kippah({ color }: { color: string }) {
  return (
    <group position={[0, 0, HEAD.height]} rotation-y={KIPPAH.tilt} scale={fitted(KIPPAH.fit)}>
      {/* The sphere's pole, turned up: only the cap round it is drawn. */}
      <mesh rotation-x={UPRIGHT}>
        <sphereGeometry args={[1, 20, 6, 0, Math.PI * 2, 0, KIPPAH.reach]} />
        <Paint color={color} />
      </mesh>
    </group>
  )
}

/** What is worn on the head, in the head's frame so it turns with a glance. */
export function Headwear({ worn }: { worn: Worn }) {
  if (worn.kind === 'hijab') return <Wrap opening={OPENING.hijab} color={worn.color} />
  if (worn.kind === 'turban') return <Turban color={worn.color} />
  if (worn.kind === 'keffiyeh') return <Keffiyeh color={worn.color} />
  if (worn.kind === 'cap') return <Cap color={worn.color} />
  return <Kippah color={worn.color} />
}

/**
 * The part of a hijab that lies on the shoulders. It belongs to the body, not
 * the head, so it stays put when the head turns.
 */
export function Shawl({ worn }: { worn: Worn }) {
  if (worn.kind !== 'hijab') return null
  return (
    <mesh position={[0, 0, 0.75]} rotation-x={UPRIGHT} castShadow>
      <cylinderGeometry args={[0.27, 0.37, 0.26, 14]} />
      <Paint color={worn.color} />
    </mesh>
  )
}
