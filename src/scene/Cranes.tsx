import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  Box3,
  DoubleSide,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import type { Group, Mesh } from 'three'
import { FERRY, flight, roosts, type Approach, type Vec3 } from '../physics/sinusoidalFerry.ts'
import { craneShockwave } from '../physics/craneShockwave.ts'
import { audience } from '../street/guzeyAudience.ts'
import type { Cell } from '../physics/index.ts'
import { HALL, type Hall } from '../street/dataCentres.ts'
import { billboard } from './bentBillboard.ts'
import { CARGOES, Freight } from './Freight.tsx'
import { KiteRig, type Rigging } from './KiteRig.tsx'
import { leafNormals } from './models.ts'
import { WORLD } from '../street/world.ts'

// m above the street: every crane skims Jensen's lake boat on its way, low enough to see him.
const SKIM = 6
const boat = WORLD.boats.find((b) => b.passengers?.includes('jensen'))
const PASS: Vec3 | null = boat ? [boat.center[0], boat.center[1], SKIM] : null

// The garden site's painted red-crowned crane (public/textures/birds). Width in metres, over twice
// life (2.4 m wingspan) so it reads across the mall; `facesLeft` is the way it looks in its picture.
// `beak` and `tail` are where its beak tip and tail feathers are in the picture, as offsets from the
// picture's centre in widths and heights, up positive: read off crane.webp (640 × 428).
const BIRDS = [
  {
    file: 'crane.webp',
    facesLeft: true,
    width: 6,
    aspect: 428 / 640,
    beak: [-0.12, 0.01],
    tail: [0.33, 0.15],
  },
]
// How much of its climb or dive a bird tilts by, as the garden's cranes do (cranes.js BANK).
const BANK = 0.6
// m below the beak tip that the load's top hangs, held in the beak; lowered into the hall's place.
const HOLD = 0.15
// m the crane keeps above the data centre's highest part while over it: the painted bird reaches
// 2 m below its centre and a rack hangs 1.35 m below the beak, so this clears both by a metre.
const OVERHEAD = 3
// m out from the building's furthest point the crane is at that height already.
const STANDOFF = 3
// m left between a load and the painted bird behind it.
const CLEARANCE = 0.15

const PLANE = new PlaneGeometry(1, 1)
const looks = BIRDS.map((bird) => {
  const map = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/birds/${bird.file}`)
  map.colorSpace = SRGBColorSpace
  // Painted, so unlit; cut out by alpha, and left out of the ink lines like the foliage.
  const material = new MeshBasicMaterial({
    map,
    alphaTest: 0.5,
    side: DoubleSide,
    toneMapped: false,
  })
  return { ...bird, material, ink: leafNormals(map) }
})

/**
 * Crane kites ferrying racks and graphics cards to the roofs, each on its sine-wave round
 * (sinusoidalFerry.ts): a painted crane turned to the viewer, as a kite is turned by the wind, its
 * load held in its beak, a streamer tail from its tail feathers.
 */
export function Cranes({ halls, cell }: { halls: Hall[]; cell: Cell }) {
  const tops = useMemo(
    () => halls.map((h): Vec3 => [h.centre[0], h.centre[1], h.deck + HALL.height + HOLD]),
    [halls],
  )
  // Climbing before the building and level over its roof, so the flight never meets the data centre.
  const approaches = useMemo(
    () => halls.map((h): Approach => ({ reach: h.reach + STANDOFF, height: h.crest + OVERHEAD })),
    [halls],
  )
  const perches = useMemo(() => roosts(cell), [cell])
  const birds = useRef<(Mesh | null)[]>([])
  const loads = useRef<(Group | null)[]>([])
  const rigs = useRef<(Rigging | null)[]>([])
  const [beak, tail, toward] = useMemo(() => [new Vector3(), new Vector3(), new Vector3()], [])
  // m from each load's hanging line to its furthest side, measured once it is built.
  const girths = useRef<number[]>([])
  const headings = useRef(Array.from({ length: FERRY.cranes }, (): Vec3 => [1, 0, 0]))
  useFrame(({ clock, camera }) => {
    const age = audience.beamTime(clock.elapsedTime)
    const wave =
      age === null || !audience.feet ? undefined : craneShockwave(audience.feet, age, cell)
    for (let i = 0; i < FERRY.cranes; i++) {
      const f = flight(i, clock.elapsedTime, tops, perches, PASS, approaches, wave)
      // At a leg's very end the path stops, and lowering onto a roof it points straight down: keep
      // the last heading across the ground rather than none, so the bird stays level, facing on.
      if (Math.hypot(f.heading[0], f.heading[1]) > 1e-6) headings.current[i] = f.heading
      const look = looks[i % looks.length]
      const bird = birds.current[i]
      if (bird) {
        const size = { ...look, height: look.width * look.aspect, bank: BANK }
        const way = billboard(bird.matrix, camera, f.at, headings.current[i], size)
        bird.matrixWorldNeedsUpdate = true
        // The picture's normal, turned to the viewer (billboard flips it with the picture).
        const flip = way > 0 === look.facesLeft ? -1 : 1
        toward.setFromMatrixColumn(bird.matrix, 2).normalize().multiplyScalar(flip)
        // The picture's beak and tail, carried through the kite's own matrix (street frame).
        beak.set(look.beak[0], look.beak[1], 0).applyMatrix4(bird.matrix)
        tail.set(look.tail[0], look.tail[1], 0).applyMatrix4(bird.matrix)
      }
      rigs.current[i]?.fly(tail.toArray() as Vec3, headings.current[i], clock.elapsedTime + i)
      const load = loads.current[i]
      if (!load) continue
      load.visible = f.laden
      if (girths.current[i] === undefined) {
        load.position.set(0, 0, 0)
        load.rotation.set(0, 0, 0)
        load.updateMatrixWorld(true)
        // World y is street up, so the across-the-ground size is world x and z.
        const size = new Box3().setFromObject(load).getSize(new Vector3())
        girths.current[i] = Math.hypot(size.x, size.z) / 2
      }
      // The painted bird is flat, a big load hung on its plane would cut through it: the load is
      // held out in front of the picture, toward the viewer, by its own girth.
      const out = girths.current[i] + CLEARANCE
      load.position.set(beak.x, beak.y, beak.z - HOLD).addScaledVector(toward, out)
      load.rotation.set(0, 0, halls[f.hall].angle)
    }
  })
  return Array.from({ length: FERRY.cranes }, (_, i) => {
    const look = looks[i % looks.length]
    return (
      <group key={i}>
        <mesh
          ref={(m) => void (birds.current[i] = m)}
          geometry={PLANE}
          material={look.material}
          matrixAutoUpdate={false}
          frustumCulled={false}
          userData={{ inkMaterial: look.ink }}
        />
        <KiteRig ref={(r) => void (rigs.current[i] = r)} />
        <group ref={(g) => void (loads.current[i] = g)} visible={false}>
          <Freight cargo={CARGOES[i % CARGOES.length]} />
        </group>
      </group>
    )
  })
}
