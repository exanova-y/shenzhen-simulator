import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import type { Group } from 'three'
import type { Look, Mood } from '../street/crowdDemographics.ts'
import type { Speaker } from '../street/timeline.ts'
import { Articulation } from './FlautistArticulations.tsx'
import { EYE_GAP, MOUTH, skin } from './figure.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.expression.ink
const SIDES = [-1, 1] as const
// Most fringes come down to the top of the eyes, leaving no forehead, and a
// dark brow on dark hair vanishes. So brows sit on the eyes' upper rim instead,
// a common cartoon convention: dark strokes on white and skin, under any fringe.
const PROUD = 0.02
// The upper lid's radii (depth, height), the outermost thing at eye level.
const LID = { depth: 0.068, height: 0.126 }
/** How far forward a brow at height z must sit to clear the skin, the eye white and the lid. */
function browDepth(y: number, z: number): number {
  const rim = LID.depth * Math.sqrt(Math.max(0, 1 - (z / LID.height) ** 2))
  return Math.max(skin(y, z), rim) + PROUD
}
// Arcs are torus segments in their own xy plane; this turns that plane to face
// +x with its y up, so an arc can be drawn on the face.
const FACING = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
)

/** One brow: height of its middle above the eye centres, tilt (rad, + raises the outer end), shape. */
interface Brow {
  lift: number
  tilt: number
  arch: boolean
}
interface Face {
  /** right of the figure (−y), then left (+y) */
  brows: [Brow, Brow]
  /** fraction of each eye the upper lid covers */
  lid: number
  mouth: 'line' | 'smirk' | 'smile'
}

const level = (lift: number): Brow => ({ lift, tilt: 0, arch: false })
// Taken aback: brows this much higher, lids gone, eased in and out at this rate.
const STARTLE = { lift: 0.09, rate: 10 }
const raised: Brow = { lift: 0.15, tilt: 0.05, arch: true }

// Brows alone cannot tell nonchalance from smugness; the lids and mouth finish it.
const FACES: Record<Mood, Face> = {
  // Low, level brows and heavy lids: nothing on this street impresses them.
  nonchalant: { brows: [level(0.1), level(0.1)], lid: 0.45, mouth: 'line' },
  // One brow cocked, the other settled low; lids lowered; mouth pulled up on the cocked side.
  smug: {
    brows: [
      { lift: 0.1, tilt: 0.12, arch: false },
      { ...raised, lift: 0.17, tilt: 0.3 },
    ],
    lid: 0.35,
    mouth: 'smirk',
  },
  // Both brows up and rounded, eyes wide open, a smile.
  happy: { brows: [raised, raised], lid: 0, mouth: 'smile' },
}

/** A torus segment of `radius` and `angle`, its middle at the top (+1) or bottom (−1). */
function Arc({
  radius,
  angle,
  middle,
  color,
}: {
  radius: number
  angle: number
  middle: 1 | -1
  color: string
}) {
  return (
    <group quaternion={FACING}>
      <mesh rotation-z={(middle * Math.PI) / 2 - angle / 2}>
        <torusGeometry args={[radius, 0.02, 6, 16, angle]} />
        <Paint color={color} />
      </mesh>
    </group>
  )
}

function Mouth({ shape }: { shape: Face['mouth'] }) {
  const depth = skin(0, MOUTH.z) + 0.02
  if (shape === 'smile') {
    // The arc's centre sits above the mouth line, so its lowest point is on it.
    return (
      <group position={[depth, 0, MOUTH.z + 0.09]}>
        <Arc radius={0.09} angle={2.1} middle={-1} color={INK} />
      </group>
    )
  }
  const smirk = shape === 'smirk'
  return (
    // A smirk is shorter, pushed to the left cheek and tipped up on that side.
    <mesh position={[depth, smirk ? 0.03 : 0, MOUTH.z]} rotation-x={smirk ? 0.3 : 0}>
      <boxGeometry args={[0.02, smirk ? 0.1 : MOUTH.width, 0.018]} />
      <Paint color={INK} />
    </mesh>
  )
}

/**
 * Brows, upper lids and mouth for a person's mood, drawn from the point between
 * the eyes (FACE in figure.ts). Without a mood: no brows, open eyes, a flat mouth.
 * A speaker's mouth opens and closes while they say a line.
 */
export function Expression(props: { look: Look; speaker?: Speaker; aghast?: () => boolean }) {
  const { look, speaker, aghast } = props
  const face = look.mood ? FACES[look.mood] : undefined
  const brows = useRef<(Group | null)[]>([])
  const lids = useRef<(Group | null)[]>([])
  const startle = useRef(0)
  useFrame((_, delta) => {
    if (!aghast) return
    const ease = 1 - Math.exp(-STARTLE.rate * Math.min(delta, 0.1))
    startle.current += (Number(aghast()) - startle.current) * ease
    brows.current.forEach((brow) => brow && (brow.position.z = startle.current * STARTLE.lift))
    lids.current.forEach((lid) => lid && (lid.visible = startle.current < 0.5))
  })
  // Blonde brows on pale skin vanish at street distance; darkening them halfway keeps the expression.
  const brow = useMemo(
    () => `#${new Color(look.hairColor).lerp(new Color(INK), 0.5).getHexString()}`,
    [look.hairColor],
  )
  return (
    <>
      <Articulation speaker={speaker}>
        <Mouth shape={face?.mouth ?? 'line'} />
      </Articulation>
      {face &&
        SIDES.map((side, i) => {
          const { lift, tilt, arch } = face.brows[i]
          const y = side * EYE_GAP
          return (
            <group key={side}>
              {/* Turning about x by side × tilt lifts the end of the brow away from the nose. */}
              <group
                ref={(group) => {
                  brows.current[i] = group
                }}
              >
                <group position={[browDepth(y, lift), y, lift]} rotation-x={side * tilt}>
                  {arch ? (
                    <group position-z={-0.09}>
                      <Arc radius={0.09} angle={1.3} middle={1} color={brow} />
                    </group>
                  ) : (
                    <mesh>
                      <boxGeometry args={[0.03, 0.13, 0.03]} />
                      <Paint color={brow} />
                    </mesh>
                  )}
                </group>
              </group>
              {face.lid > 0 && (
                <group
                  ref={(group) => {
                    lids.current[i] = group
                  }}
                >
                  // A cap of a sphere, a little larger than the eye white and in front // of the
                  pupil, covering its top `lid` fraction. The sphere's pole is // +y; a quarter turn
                  about x stands it up.
                  <mesh
                    position={[0, y, 0]}
                    rotation-x={Math.PI / 2}
                    scale={[LID.depth, LID.height, 0.116]}
                  >
                    <sphereGeometry
                      args={[1, 16, 8, 0, Math.PI * 2, 0, Math.acos(1 - 2 * face.lid)]}
                    />
                    <Paint color={look.skin} skin />
                  </mesh>
                </group>
              )}
            </group>
          )
        })}
    </>
  )
}
