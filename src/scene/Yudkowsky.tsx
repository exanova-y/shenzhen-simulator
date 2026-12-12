import type { Look } from '../street/crowdDemographics.ts'
import { beard, LOCK } from './beard.ts'
import { Cutout } from './Cutout.tsx'
import { FACE, HEAD } from './figure.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const HAIR = CHROMA.yudkowsky.hair
const BLACK = CHROMA.yudkowsky.black
// The hat is pulled down over the crown, wide enough to take the head and the
// cropped hair on it: the head is broader than deep, so the hat is oval too.
const HAT = { rest: HEAD.height + 0.2, brim: 0.5, crown: [0.34, 0.35], height: 0.36, oval: 1.14 }

// Round the jaw and proud of the chin, its top just under the mouth so the mouth still shows.
const BEARD = beard([FACE.x - 0.12, 0, FACE.z - 0.37], [0.2, 0.3, 0.13])

// Hair hanging from the brim to below the ears round the sides and back, open at the face. An
// oval shell just outside the head at its widest (radii 0.36 by 0.42), flaring a little as it falls.
const MANE = { top: HAT.rest, length: 0.46, radius: [0.4, 0.45], oval: 1.15, face: 2.1 }

const LOOK: Look = {
  origin: 'russian',
  skin: CHROMA.yudkowsky.skin,
  // Cropped under the hat, which no model fits inside; the length below the brim is MANE and the drape.
  hair: 'crop',
  hairFall: 0.25,
  hairColor: HAIR,
  glasses: 'square',
  top: BLACK,
  bottom: BLACK,
  stature: 1.04,
}

/**
 * Eliezer Yudkowsky as a cutout in traditional Orthodox Jewish dress: a black
 * wide-brimmed hat, black coat over a white shirt, full beard and sidelocks.
 * He sits at the origin, facing +x, z up. His head does not turn, so the hat,
 * beard and sidelocks, drawn in the body's frame, stay where they belong.
 */
export function Yudkowsky() {
  return (
    <Cutout look={LOOK} seated>
      {/* Hat: a flat brim and a low crown with a band round its foot. */}
      <group position={[0, 0, HAT.rest]} scale={[1, HAT.oval, 1]}>
        <mesh rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[HAT.brim, HAT.brim, 0.03, 24]} />
          <Paint color={BLACK} />
        </mesh>
        <mesh position={[0, 0, HAT.height / 2]} rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[HAT.crown[0], HAT.crown[1], HAT.height, 20]} />
          <Paint color={BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.045]} rotation-x={UPRIGHT}>
          <cylinderGeometry args={[HAT.crown[1] + 0.006, HAT.crown[1] + 0.008, 0.06, 20]} />
          <Paint color={CHROMA.yudkowsky.hatBand} />
        </mesh>
      </group>

      {/* The beard, wrapped onto the jaw (beard.ts): none of it inside the head. */}
      <mesh geometry={BEARD}>
        <Paint color={HAIR} />
      </mesh>
      {/* The open side faces +x: a cylinder's angle 0 lies on -y once stood upright. */}
      <mesh
        position={[0, 0, MANE.top - MANE.length / 2]}
        rotation-x={UPRIGHT}
        scale={[1, 1, MANE.oval]}
        castShadow
      >
        <cylinderGeometry
          args={[
            MANE.radius[0],
            MANE.radius[1],
            MANE.length,
            32,
            1,
            true,
            Math.PI / 2 + MANE.face / 2,
            Math.PI * 2 - MANE.face,
          ]}
        />
        <Paint color={HAIR} doubleSided />
      </mesh>
      {/* Sidelocks, hanging in front of each ear, clear of the head. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[LOCK.x, side * LOCK.out, LOCK.top - LOCK.length / 2]}
          rotation-x={UPRIGHT}
        >
          <cylinderGeometry args={[LOCK.radius, LOCK.radius * 0.75, LOCK.length, 8]} />
          <Paint color={HAIR} />
        </mesh>
      ))}

      {/* The white shirt, showing where the coat is open at the chest. */}
      <mesh position={[0.262, 0, 0.6]} rotation-y={0.16}>
        <boxGeometry args={[0.03, 0.13, 0.34]} />
        <Paint color={CHROMA.yudkowsky.shirt} />
      </mesh>
    </Cutout>
  )
}
