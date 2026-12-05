import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Quaternion, Vector3 } from 'three'
import type { Group } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { FLAUTIST } from '../street/flautist.ts'
import { beard } from './beard.ts'
import { Cutout } from './Cutout.tsx'
import { FACE, MOUTH } from './figure.ts'
import { Alms } from './FlautistAlms.tsx'
import { Notes } from './FlautistNotes.tsx'
import { Paint } from '../rendering/Paint.tsx'

// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const Y = new Vector3(0, 1, 0)
const WHITE = '#e9e6de'
const CARDBOARD = '#b98d56'
const BAMBOO = '#c9a45c'
const THREAD = '#8f1d1d'
// Figure metres. Like the phones, the dizi is drawn over life size so it reads beside mitten
// hands. It lies across the lips and runs out to his right (−y), as a dizi is held; the
// embouchure is just left of the mouth's centre.
const DIZI = { x: FACE.x + 0.11, z: FACE.z + MOUTH.z + 0.02, from: 0.14, to: -0.92, radius: 0.034 }
// Finger holes along the top, counted from the mouth; the dimo (membrane) hole sits between
// the embouchure and the first of them, which is what gives the dizi its buzz.
const HOLES = [-0.3, -0.38, -0.46, -0.58, -0.66, -0.74]
const DIMO = -0.14
const BINDINGS = [0.1, -0.22, -0.82, -0.89]
// Left hand nearer the mouth, right hand further out, both just under the tube.
const HANDS: [number, number, number][] = [
  [DIZI.x, -0.34, DIZI.z - 0.05],
  [DIZI.x, -0.66, DIZI.z - 0.05],
]
const SHOULDERS = [new Vector3(0, 0.3, 0.68), new Vector3(0, -0.3, 0.68)]
// A wispy goatee under the mouth, clear of the flute in front of it.
const GOATEE = beard([FACE.x - 0.1, 0, FACE.z - 0.44], [0.08, 0.08, 0.13])
const SWAY = { rate: 0.9, roll: 0.035, nod: 0.025 } // rad/s and rad: playing with the body

const LOOK: Look = {
  origin: 'chinese',
  skin: '#d8a982',
  hair: 'crop',
  hairColor: '#dcdad4',
  // Heavy lids: lost in the tune.
  mood: 'nonchalant',
  // A white 老头衫, the cotton undershirt old men wear out on the street in Shenzhen's heat.
  top: '#f1efe8',
  bottom: '#4b5561',
  stature: 0.96,
}

/** An arm as a cylinder from the shoulder to the hand, ending in a mitten. */
function Arm({ from, hand }: { from: Vector3; hand: [number, number, number] }) {
  const to = new Vector3(...hand)
  const along = to.clone().sub(from)
  const turn = new Quaternion().setFromUnitVectors(Y, along.clone().normalize())
  return (
    <>
      <mesh position={from.clone().add(to).multiplyScalar(0.5)} quaternion={turn}>
        <cylinderGeometry args={[0.072, 0.082, along.length(), 8]} />
        <Paint color={LOOK.skin} />
      </mesh>
      <mesh position={to}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={LOOK.skin} />
      </mesh>
    </>
  )
}

/** The dizi: bamboo tube, silk bindings, finger holes, and a red knot with a tassel at its end. */
function Dizi() {
  const length = DIZI.from - DIZI.to
  return (
    <group position={[DIZI.x, 0, DIZI.z]}>
      <mesh position-y={(DIZI.from + DIZI.to) / 2} castShadow>
        <cylinderGeometry args={[DIZI.radius, DIZI.radius * 0.92, length, 10]} />
        <Paint color={BAMBOO} />
      </mesh>
      {BINDINGS.map((y) => (
        <mesh key={y} position-y={y}>
          <cylinderGeometry args={[DIZI.radius + 0.006, DIZI.radius + 0.006, 0.025, 10]} />
          <Paint color={THREAD} />
        </mesh>
      ))}
      {[0.04, DIMO, ...HOLES].map((y) => (
        <mesh key={y} position={[0, y, DIZI.radius]} scale={[1, 1, 0.3]}>
          <icosahedronGeometry args={[y === DIMO ? 0.016 : 0.012, 0]} />
          <Paint color="#2a1c10" />
        </mesh>
      ))}
      {/* 中国结: a knot hanging from the far end, its tassel swinging below. */}
      <mesh position={[0, DIZI.to - 0.02, -0.08]} rotation-x={UPRIGHT}>
        <torusGeometry args={[0.035, 0.014, 6, 4]} />
        <Paint color="#c4161c" />
      </mesh>
      <mesh position={[0, DIZI.to - 0.02, -0.2]} rotation-x={UPRIGHT}>
        <cylinderGeometry args={[0.012, 0.03, 0.16, 6]} />
        <Paint color="#c4161c" />
      </mesh>
    </group>
  )
}

/**
 * An old man sitting on the paving with a dizi to his lips: white undershirt, grey
 * trousers, cropped white hair and a goatee. He sways a little as he plays. At the
 * origin, facing +x, z up; the tune itself is in acoustics.
 */
function Grandpa() {
  const body = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!body.current) return
    const phase = clock.elapsedTime * SWAY.rate
    body.current.rotation.x = SWAY.roll * Math.sin(phase)
    body.current.rotation.y = SWAY.nod * Math.sin(phase * 0.5)
  })
  return (
    <group ref={body}>
      <Cutout look={LOOK} seated holding>
        <mesh geometry={GOATEE}>
          <Paint color={WHITE} />
        </mesh>
        <Dizi />
        {SHOULDERS.map((from, i) => (
          <Arm key={i} from={from} hand={HANDS[i]} />
        ))}
      </Cutout>
    </group>
  )
}

/**
 * The flautist's pitch: a flattened carton to sit on, the old man and his
 * dizi, an enamel mug for coins, a payment code on a stand (nobody in Shenzhen carries
 * change), and a carton flap lettered 笛子独奏《梁祝》, "dizi solo: The Butterfly Lovers".
 * Notes drift up from the flute's end. Street coordinates, z up.
 */
export function Flautist() {
  return (
    <group position={[FLAUTIST.at[0], FLAUTIST.at[1], 0]} rotation-z={FLAUTIST.facing}>
      <mesh position={[0.15, 0, 0.01]} receiveShadow>
        <boxGeometry args={[1.15, 0.85, 0.02]} />
        <Paint color={CARDBOARD} />
      </mesh>
      <group position-z={0.02}>
        <Grandpa />
      </group>
      <Notes from={[0.3, -0.85, 1.05]} />
      <Alms />
    </group>
  )
}
