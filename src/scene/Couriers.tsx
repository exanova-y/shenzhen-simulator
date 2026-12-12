import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BoxGeometry } from 'three'
import type { Group } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { Dispatch, fly, type Stop } from '../physics/courier.ts'
import { Paint } from '../rendering/Paint.tsx'
import { WORLD } from '../street/world.ts'
import { Quadcopter } from './quadcopter.tsx'

const FLEET = 8
// The hawkers' 0.6 m camera drone, grown to a 1.5 m delivery frame: readable from 20 m below.
const SCALE = 2.5
// Metres out from a shop's wall to where the parcel is set down, clear of the doorway.
const KERB = 2
// Radians a drone pitches its nose down at top speed.
const PITCH = 0.18
// The parcel slung under the body, in the drone's own (unscaled) metres.
const PARCEL = new BoxGeometry(0.16, 0.12, 0.1)
// Metres (unscaled) from the body's centre down to the parcel's bottom, which it lands on.
const STANCE = 0.16

/** Every shop bay's pavement and every sampan's canopy: where a parcel can go. */
function stops(): { bays: Stop[]; boats: Stop[] } {
  const bays = WORLD.bays.map(({ center, normal }): Stop => ({
    kind: 'bay',
    at: [center[0] + normal[0] * KERB, center[1] + normal[1] * KERB],
  }))
  const boats = WORLD.boats.map((boat, index): Stop => ({ kind: 'boat', boat, index }))
  return { bays, boats }
}

/**
 * Delivery drones criss-crossing paved Huaqiangbei 20 m up, shop to shop and now
 * and then onto a sampan, in staircase routes (physics/courier.ts).
 */
export function Couriers() {
  const dispatch = useMemo(() => {
    const { bays, boats } = stops()
    return new Dispatch(bays, boats, FLEET)
  }, [])
  const drones = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    dispatch.step(time)
    dispatch.flights.forEach((flight, i) => {
      const drone = drones.current[i]
      if (!drone) return
      const { at, heading, lean } = fly(flight, time)
      drone.position.set(at[0], at[1], at[2] + STANCE * SCALE)
      // Yaw to the leg, then nose down (about the body's y) by how fast it is going.
      drone.rotation.set(0, PITCH * lean, heading, 'ZYX')
    })
  })
  return Array.from({ length: FLEET }, (_, i) => (
    <group key={i} ref={(drone) => void (drones.current[i] = drone)} scale={SCALE}>
      <Quadcopter />
      <mesh geometry={PARCEL} position={[0, 0, -0.11]} castShadow>
        <Paint color={CHROMA.quadcopter.parcel} />
      </mesh>
    </group>
  ))
}
