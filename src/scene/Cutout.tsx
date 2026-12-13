import { Suspense, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group, Vector3 } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import type { Speaker } from '../street/timeline.ts'
import { Expression } from './Expression.tsx'
import { Eyes } from './Eyes.tsx'
import { Gaze } from './Gaze.tsx'
import { FACE, HEAD } from './figure.ts'
import { Hair } from './Hair.tsx'
import { Drape, Headwear, Shawl } from './Headwear.tsx'
import { Near } from './Lod.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { Astride, Reach } from './Astride.tsx'
import { Phone } from './Phone.tsx'
import { useGlow, Wash } from './DoomscrollingIlluminance.tsx'
import { Speech } from './Speech.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.cutout.ink
// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const SIDES = [-1, 1]
// Hair is modelled on a unit skull; a touch larger than the head keeps it from sinking in.
const HAIR_FIT = 1.04
const SEAT_DROP = 0.24
// rad; how far a head hangs over a phone held below the chin
const READING_BOW = 0.45
// Figure metres: where a speech bubble's pointer ends, a hand's width above the hair.
const BUBBLE = 1.75
// Metres. Further off than this a face is a few pixels, not worth its dozen draw calls.
const FACE_RANGE = 70

/**
 * A paper-cutout cartoon person: head as big as the body, eyes that touch,
 * mitten hands, no knees. The hair is a model stretched over the ball head.
 * About 1.6 m tall at stature 1, standing at the origin, facing +x, z up.
 * Children are drawn in the figure's own frame: things worn or carried.
 */
interface CutoutProps {
  look: Look
  /** sitting on the ground, legs straight out in front */
  seated?: boolean
  /** a part in the lakeside conversation: bubbles over the head, a moving mouth */
  speaker?: Speaker
  /** clock time until which they look at the viewer, e.g. after being bumped */
  heed?: () => number
  /** clock time until which the head sweeps round, e.g. a phone reader who walked into someone */
  scan?: () => number
  /** whether the face is taken aback: brows up, lids open (eyes keep their size) */
  aghast?: () => boolean
  /** a point in the world the head turns to, over the viewer, while there is one */
  toward?: () => Vector3 | null
  /** hanging by the hands: both arms straight up beside the head */
  hanging?: boolean
  /** astride a moped: seated, feet down on a floorboard, hands forward on the grips */
  riding?: boolean
  /** both arms are drawn by the children instead, e.g. raised to hold a flute */
  holding?: boolean
  children?: ReactNode
}

function Legs({ look, seated }: { look: Look; seated: boolean }) {
  return SIDES.map((side) => (
    <group key={side}>
      <mesh
        position={seated ? [0.6, side * 0.13, 0.1] : [0.05, side * 0.13, 0.04]}
        scale={seated ? [0.05, 0.12, 0.15] : [0.17, 0.12, 0.05]}
      >
        <icosahedronGeometry args={[1, 1]} />
        <Paint color={INK} />
      </mesh>
      <mesh position={seated ? [0.33, side * 0.13, 0.1] : [0, side * 0.13, 0.17]}>
        <boxGeometry args={seated ? [0.5, 0.2, 0.2] : [0.2, 0.2, 0.2]} />
        <Paint color={look.bottom} />
      </mesh>
    </group>
  ))
}
export function Cutout(props: CutoutProps) {
  const { look, speaker, heed, scan, aghast, toward, hanging, holding, riding = false } = props
  const { children } = props
  const seated = riding || !!props.seated
  const head = useRef<Group>(null)
  // A feed cuts between clips; a call holds one steady screen, so only readers flicker.
  const glow = useGlow(look.phone === 'reading', look.skin)
  // A yarmulke sits on the hair; everything else worn on the head hides it.
  const covered = !!look.headwear && look.headwear.kind !== 'kippah'
  return (
    <group scale={look.stature}>
      {riding ? <Astride look={look} /> : <Legs look={look} seated={seated} />}
      {/* Sitting lowers everything above the legs by their height. */}
      <group position-z={seated ? -SEAT_DROP : 0}>
        {/* On a phone, the right arm (−y) is drawn by Phone instead. */}
        {SIDES.filter((side) => !holding && !(look.phone && side < 0)).map((side) =>
          riding ? (
            <Reach key={side} look={look} side={side} />
          ) : (
            <group key={side}>
              <mesh
                position={hanging ? [0, side * 0.47, 1.2] : [0, side * 0.33, 0.55]}
                rotation-x={hanging ? UPRIGHT : UPRIGHT + side * 0.25}
              >
                <cylinderGeometry args={[0.075, 0.085, hanging ? 1 : 0.36, 8]} />
                <Paint color={look.top} />
              </mesh>
              <mesh position={hanging ? [0, side * 0.47, 1.75] : [0, side * 0.39, 0.36]}>
                <icosahedronGeometry args={[0.085, 1]} />
                <Paint color={look.skin} skin />
              </mesh>
            </group>
          ),
        )}
        <mesh position={[0, 0, 0.53]} rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[0.24, 0.33, 0.56, 12]} />
          <Paint color={look.top} />
        </mesh>
        {/* Head, hair and face turn together; long hair below the jaw follows through Drape. */}
        <Gaze
          pivot={head}
          heed={heed}
          scan={scan}
          toward={toward}
          mode={look.tracks ? 'track' : look.glances ? 'glance' : undefined}
          bow={look.phone === 'reading' ? READING_BOW : 0}
        >
          <mesh position={[0, 0, HEAD.height]} scale={HEAD.radii} castShadow>
            <icosahedronGeometry args={[1, 3]} />
            {glow?.skin ? (
              <primitive object={glow.skin.material} attach="material" />
            ) : (
              <Paint color={look.skin} skin />
            )}
          </mesh>
          {look.headwear && <Headwear worn={look.headwear} />}
          {covered ? null : (
            <group
              position={[0, 0, HEAD.height]}
              scale={HEAD.radii.map((r) => r * HAIR_FIT) as [number, number, number]}
            >
              <Suspense fallback={null}>
                <Hair style={look.hair} color={look.hairColor} />
              </Suspense>
            </group>
          )}
          <Near range={FACE_RANGE} position={[FACE.x, 0, FACE.z]}>
            <Eyes look={look} />
            <Expression look={look} speaker={speaker} aghast={aghast} />
          </Near>
          {/* Only a phone held out to read lights the face; at the ear the screen faces the cheek.
              In v2 optics that light is in the head's skin instead (glow.skin). */}
          {look.phone === 'reading' && glow && !glow.skin && (
            <Near range={FACE_RANGE}>
              <Wash glow={glow} />
            </Near>
          )}
          {/* A phone at the ear goes where the head goes. */}
          {look.phone === 'call' && <Phone use="call" look={look} />}
        </Gaze>
        {look.phone === 'reading' && <Phone use="reading" look={look} lit={glow?.screen} />}
        {look.headwear && <Shawl worn={look.headwear} />}
        {look.hairFall && !covered ? (
          <Drape fall={look.hairFall} color={look.hairColor} head={head} />
        ) : null}
        {speaker && <Speech speaker={speaker} height={BUBBLE} />}
        {children}
      </group>
    </group>
  )
}
