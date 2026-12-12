import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { alarms } from '../acoustics/cues.ts'
import { torus, type Fleet, type Viewer } from '../physics/index.ts'
import type { Heckle, Rider } from '../street/escooters.ts'
import { Cutout } from './Cutout.tsx'
import { HEAD } from './figure.ts'
import { Moped } from './Moped.tsx'
import { SADDLE, type Kit } from './chassis.ts'
import { Paint } from '../rendering/Paint.tsx'
import { Shout } from './Shout.tsx'
import { useDeckLift } from './variants.ts'

const WALKING_EYE = 3 // metres; as in Crowd, higher than this the viewer is not on the street
const BUBBLE = 2.45 // metres above the road: clear of the tallest rider's helmet on the saddle
const KITS: Kit[] = ['bare', 'crate', 'bare', 'apron']

const said = (h: Heckle | undefined) => (h ? `${h.zh} ${h.en}` : null)

/** Hemisphere over the ball head, a little larger so the hair stays under it. */
function Helmet({ color }: { color: string }) {
  return (
    <mesh
      position={[0, 0, HEAD.height + 0.04]}
      rotation-x={Math.PI / 2}
      scale={[HEAD.radii[0] * 1.12, HEAD.radii[2] * 1.12, HEAD.radii[1] * 1.12]}
    >
      <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <Paint color={color} />
    </mesh>
  )
}

/** A kit per rider, from their looks: the same on every load, varied across the stream. */
function kit(rider: Rider): Kit {
  let h = 0
  for (const ch of JSON.stringify(rider.look)) h = (h * 31 + ch.charCodeAt(0)) | 0
  return KITS[Math.abs(h) % KITS.length]
}

function Ridden({ rider }: { rider: Rider }) {
  return (
    <>
      <Moped paint={rider.paint} kit={kit(rider)} />
      <group position={[SADDLE.x, 0, SADDLE.z]}>
        <Cutout look={rider.look} riding>
          <Helmet color={rider.helmet} />
        </Cutout>
      </group>
    </>
  )
}

/**
 * The scooter stream. One frame loop steps the fleet against the viewer, hands
 * horns and shouts to the soundscape, then places each scooter, leaning into its weave.
 */
export function Scooters({ fleet }: { fleet: Fleet }) {
  const yaws = useRef<(Group | null)[]>([])
  const lift = useDeckLift(yaws)
  const rolls = useRef<(Group | null)[]>([])
  const last = useRef<[number, number] | null>(null)

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const here: [number, number] = [camera.position.x, -camera.position.z]
    const before = last.current ?? here
    last.current = here
    const viewer: Viewer | null =
      camera.position.y < WALKING_EYE
        ? { position: here, velocity: [(here[0] - before[0]) / dt, (here[1] - before[1]) / dt] }
        : null
    for (const alarm of fleet.step(clock.elapsedTime, dt, viewer, torus.cell)) alarms.emit(alarm)
    fleet.scooters.forEach((s, i) => {
      yaws.current[i]?.position.set(
        s.position[0],
        s.position[1],
        lift(i, fleet.footing.height(s.position)),
      )
      yaws.current[i]?.rotation.set(0, 0, Math.atan2(s.heading[1], s.heading[0]))
      rolls.current[i]?.rotation.set(-s.lean, 0, 0)
    })
  })

  return fleet.scooters.map((s, i) => (
    <group key={i} ref={(g) => void (yaws.current[i] = g)}>
      <group ref={(g) => void (rolls.current[i] = g)}>
        <Ridden rider={s.rider} />
      </group>
      {/* Read live: the scooter at index i is replaced each time a rider sets off again. */}
      <Shout line={() => said(fleet.scooters[i].shout?.heckle)} height={BUBBLE} />
    </group>
  ))
}
