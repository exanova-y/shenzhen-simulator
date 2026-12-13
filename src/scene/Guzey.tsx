import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Frustum, Group, Matrix4, Vector3 } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { Cutout } from './Cutout.tsx'
import { GuzeyBook } from './GuzeyBook.tsx'
import { Firecrackers } from './Firecrackers.tsx'
import { VioletBlast } from './VioletBlast.tsx'
import { StarRail } from './StarRail.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'
import { audience } from '../street/guzeyAudience.ts'
import { sightOf, toStreet } from './sight.ts'
import { nearestFeet } from '../physics/peopleLod.ts'
import { torus } from '../physics/index.ts'

const UPRIGHT = Math.PI / 2
const KNIT = CHROMA.guzey.knit
const RIB = CHROMA.guzey.rib
const SCARF = CHROMA.guzey.scarf
const FAINT = 1.35 // rad he tips back when he faints: nearly flat on the paving
const WALKING_EYE = 3 // metres: above this the walker is on a roof or a cable, not before him
const seat = new Vector3()
const chest = new Vector3()
const view = new Frustum()
const projection = new Matrix4()

const LOOK: Look = {
  origin: 'russian',
  skin: CHROMA.guzey.skin,
  // Cropped close and blond, as he usually wears it.
  hair: 'crop',
  hairColor: CHROMA.guzey.hair,
  glasses: 'round',
  tracks: true,
  watchful: true,
  top: KNIT,
  bottom: CHROMA.guzey.trousers,
  stature: 1.05,
  // Deadpan: level brows, heavy lids, a flat mouth. Taken aback, the brows shoot up and the lids open.
  mood: 'nonchalant',
}

/**
 * Alexey Guzey as a cutout: oatmeal sweater with ribbed hem and cuffs, grey
 * scarf, round glasses, a coffee in his left hand and a book in his right. He sits at the
 * origin, facing +x, z up.
 */
export function Guzey() {
  const self = useRef<Group>(null)
  // Tipped back when he faints, about his seat, so the crosshair test still reads where he sits.
  const body = useRef<Group>(null)
  // The crosshair test reads where he is drawn, so it follows the seat wherever Water puts it.
  // The scene clock, for the face to read: brows up and lids open while he is taken aback.
  const clockTime = useRef(0)
  useFrame(({ camera, clock }) => {
    clockTime.current = clock.elapsedTime
    if (!self.current) return
    // He faces +x; a turn about y by a negative angle tips his head back toward −x.
    // Fainting tips him over; the firecrackers throw him up in backflips (firecrackerImpulse.ts).
    const flung = audience.flung(clock.elapsedTime)
    const over = audience.swoon(clock.elapsedTime).over + flung.over
    self.current.getWorldPosition(seat)
    if (body.current) {
      body.current.rotation.y = -(over * FAINT + flung.spin)
      // The bench is rotated. Convert the street displacement into its local frame.
      const position = body.current.position
      if (flung.east || flung.north) {
        position.set(seat.x + flung.east, seat.y + flung.lift, seat.z - flung.north)
        self.current.worldToLocal(position)
      } else position.set(0, 0, flung.lift)
    }
    const walking = camera.position.y < WALKING_EYE
    // In view: his chest inside the picture. Walls between are not checked.
    const sight = walking ? sightOf(camera) : null
    const home = toStreet(seat)
    const feet = sight ? nearestFeet(sight.eye, home, torus.cell) : home
    chest.set(feet[0], feet[2] + 0.8, -feet[1])
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const inView =
      view.containsPoint(chest) ||
      (flung.lift > 0 &&
        view.containsPoint(
          chest.set(chest.x + flung.east, chest.y + flung.lift, chest.z - flung.north),
        ))
    audience.survey(feet, sight, clock.elapsedTime, inView, home)
  })
  return (
    <group ref={self}>
      <group ref={body}>
        <Cutout
          look={LOOK}
          seated
          speaker="guzey"
          heed={() => audience.attention}
          aghast={() => audience.hushed(clockTime.current)}
        >
          {/* Sweater ribbing: a band at the hem and one at each cuff. */}
          <mesh position={[0, 0, 0.29]} rotation-x={UPRIGHT}>
            <cylinderGeometry args={[0.335, 0.34, 0.08, 12]} />
            <Paint color={RIB} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0, side * 0.365, 0.43]} rotation-x={UPRIGHT + side * 0.25}>
              <cylinderGeometry args={[0.09, 0.09, 0.07, 8]} />
              <Paint color={RIB} />
            </mesh>
          ))}

          {/* Scarf: wound once round the neck, one end hanging down the front. */}
          <mesh position={[0, 0, 0.82]}>
            <torusGeometry args={[0.22, 0.085, 8, 14]} />
            <Paint color={SCARF} />
          </mesh>
          <mesh position={[0.27, 0.09, 0.6]} rotation-y={0.12}>
            <boxGeometry args={[0.05, 0.15, 0.4]} />
            <Paint color={SCARF} />
          </mesh>

          {/* Coffee: a paper cup with a sleeve and lid, in the left hand. */}
          <group position={[0.1, 0.42, 0.47]} rotation-x={UPRIGHT}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.055, 0.2, 10]} />
              <Paint color={CHROMA.guzey.cup} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.07, 0.063, 0.09, 10]} />
              <Paint color={CHROMA.guzey.cupSleeve} />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.025, 10]} />
              <Paint color={CHROMA.guzey.cupLid} />
            </mesh>
          </group>

          {/* Book in the right hand: gone when taken, another pulled out later. */}
          <GuzeyBook />
        </Cutout>
      </group>
      <Firecrackers />
      <VioletBlast />
      <StarRail body={body} />
    </group>
  )
}
