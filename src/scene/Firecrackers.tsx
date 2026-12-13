import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, DoubleSide, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Group, InstancedMesh } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { FIRECRACKERS, POPS } from '../physics/firecrackerImpulse.ts'
import { audience } from '../street/guzeyAudience.ts'
import { unlined } from './models.ts'

const HUE = CHROMA.narrator
const N = FIRECRACKERS.count
// The string lies on the paving in front of his seat (his frame: +x ahead, z up), across him.
const STRING = { x: 0.55, from: -0.45, to: 0.45, wave: 0.06, lift: 0.025 } // m
const TUBE = { radius: 0.022, length: 0.1, big: 2.6 } // m; the last cracker's scale
const FLASH = { small: 0.25, big: 1.4, hold: 0.12, bigHold: 0.35 } // m, s
const SHREDS = 8 // red paper bits each pop throws
const SHRED = { size: 0.045, speed: 1.6, up: [1.5, 3.5] } // m, m/s
const LITTER = 30 // s after the throw the shreds are swept away
const G = FIRECRACKERS.gravity

/** Where cracker `i` lies on the string, alternating either side of the fuse. */
const lying = (i: number) => {
  const u = i / (N - 1)
  const x = STRING.x + STRING.wave * Math.sin(3 * Math.PI * u) + (i % 2 ? 0.03 : -0.03)
  return new Vector3(x, STRING.from + (STRING.to - STRING.from) * u, STRING.lift)
}
const PLACES = Array.from({ length: N }, (_, i) => lying(i))

// Each shred's launch, seeded so a replay throws the same confetti.
let seed = FIRECRACKERS.seed
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const FLIGHTS = Array.from({ length: N * SHREDS }, () => {
  const angle = rand() * Math.PI * 2
  const speed = SHRED.speed * (0.4 + rand())
  const up = SHRED.up[0] + (SHRED.up[1] - SHRED.up[0]) * rand()
  return { vx: speed * Math.cos(angle), vy: speed * Math.sin(angle), up, spin: 8 + 12 * rand() }
})

const [m, at, size, q, e] = [
  new Matrix4(),
  new Vector3(),
  new Vector3(),
  new Quaternion(),
  new Euler(),
]
const ACROSS = new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 2)) // a tube's y axis to x
const hide = (mesh: InstancedMesh | null, k: number) => mesh?.setMatrixAt(k, m.makeScale(0, 0, 0))

/**
 * The string of firecrackers thrown at Alexey with "Happy New Year!" (firecrackerImpulse.ts): red
 * tubes on a gold fuse at his feet, each gone in a flash as it pops and throwing red paper shreds
 * that settle on the paving; the last, big one goes off under him. Mounted in his seat's frame.
 */
export function Firecrackers() {
  const root = useRef<Group>(null)
  const fuse = useRef<Group>(null)
  const tubes = useRef<InstancedMesh>(null)
  const flashes = useRef<InstancedMesh>(null)
  const shreds = useRef<InstancedMesh>(null)
  useFrame(({ clock }) => {
    const t = audience.fuse(clock.elapsedTime)
    const live = t !== null && t >= 0 && t < LITTER
    if (root.current) root.current.visible = live
    if (!live) return
    if (fuse.current) fuse.current.visible = t < POPS[N - 1]
    POPS.forEach((pop, i) => {
      const big = i === N - 1
      const since = t - pop
      if (since < 0) {
        const scale = big ? TUBE.big : 1
        tubes.current?.setMatrixAt(i, m.compose(PLACES[i], ACROSS, size.set(scale, scale, scale)))
      } else hide(tubes.current, i)
      const hold = big ? FLASH.bigHold : FLASH.hold
      const r = since >= 0 && since < hold ? Math.sin((Math.PI * since) / hold) : 0
      const reach = (big ? FLASH.big : FLASH.small) * r + 1e-4
      flashes.current?.setMatrixAt(i, m.compose(PLACES[i], q.identity(), size.setScalar(reach)))
      for (let k = 0; k < SHREDS; k++) {
        const n = i * SHREDS + k
        if (since < 0) {
          hide(shreds.current, n)
          continue
        }
        // A projectile until it meets the paving, then lying where it fell.
        const f = FLIGHTS[n]
        const flight = Math.min(since, (2 * f.up) / G)
        at.set(f.vx * flight, f.vy * flight, f.up * flight - (G * flight * flight) / 2)
        at.add(PLACES[i]).setZ(Math.max(0.004, at.z + 0.004))
        const landed = since >= (2 * f.up) / G
        q.setFromEuler(
          landed ? e.set(0, 0, f.spin) : e.set(f.spin * flight, f.spin * flight * 0.7, 0),
        )
        shreds.current?.setMatrixAt(n, m.compose(at, q, size.setScalar(1)))
      }
    })
    for (const mesh of [tubes, flashes, shreds])
      if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
  })
  const bare = { inkMaterial: unlined }
  const [first, last] = [PLACES[0], PLACES[N - 1]]
  const run = last.clone().sub(first)
  return (
    <group ref={root} visible={false}>
      <group ref={fuse}>
        <mesh
          position={first.clone().add(last).multiplyScalar(0.5).setZ(STRING.lift)}
          quaternion={new Quaternion().setFromUnitVectors(
            new Vector3(0, 1, 0),
            run.clone().normalize(),
          )}
        >
          <cylinderGeometry args={[0.008, 0.008, run.length(), 5]} />
          <meshBasicMaterial color={HUE.crackerBand} toneMapped={false} />
        </mesh>
      </group>
      <instancedMesh ref={tubes} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[TUBE.radius, TUBE.radius, TUBE.length, 8]} />
        <meshBasicMaterial color={HUE.cracker} toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        ref={flashes}
        args={[undefined, undefined, N]}
        frustumCulled={false}
        userData={bare}
      >
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial
          color={HUE.crackerFlash}
          transparent
          opacity={0.85}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={shreds}
        args={[undefined, undefined, N * SHREDS]}
        frustumCulled={false}
        userData={bare}
      >
        <planeGeometry args={[SHRED.size, SHRED.size * 0.7]} />
        <meshBasicMaterial color={HUE.cracker} side={DoubleSide} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
