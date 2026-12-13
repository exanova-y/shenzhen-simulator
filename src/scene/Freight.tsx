// What a crane carries to a data centre: a graphics card, a server rack or one of the curiosities
// (FreightCuriosities.tsx), held in its beak. Drawn hanging down from its sling point (z 0 at the
// top), so it is lowered into the hall it is for.
// Paints are the GPU-cluster boat's (chroma/conveyances.ts boats), so the hardware matches.
import { useMemo } from 'react'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'
import {
  CarriedOctobot,
  CircuitBoard,
  CrtMonitor,
  QuantumComputer,
  SatelliteDish,
  Wafers,
} from './FreightCuriosities.tsx'
import { rackFace } from './hardware.ts'

const BOAT = CHROMA.boats
// Metres. Larger than life, as the crane is: a real card is 0.3 m, lost beside a 6 m bird.
const CARD = { length: 1.6, width: 0.7, thick: 0.22, fan: 0.25 }
const RACK = { depth: 0.6, width: 0.4, height: 1.2 }
// Cylinders are built along y; turned a quarter about x they stand along z.
const UPRIGHT = Math.PI / 2

/** A graphics card hung flat: shroud, a green edge down each long side, two fans underneath. */
function GraphicsCard() {
  return (
    <group position-z={-CARD.thick / 2}>
      <mesh castShadow>
        <boxGeometry args={[CARD.length, CARD.width, CARD.thick]} />
        <Paint color={BOAT.cardShroud} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, side * (CARD.width / 2 + 0.02), 0]}>
          <boxGeometry args={[CARD.length * 0.86, 0.05, CARD.thick * 0.5]} />
          <Paint color={BOAT.cardEdge} />
        </mesh>
      ))}
      {/* Underneath, where the street looks up at it. */}
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0, -CARD.thick / 2 - 0.03]} rotation-x={UPRIGHT}>
          <cylinderGeometry args={[CARD.fan, CARD.fan, 0.06, 20]} />
          <Paint color={BOAT.fan} />
        </mesh>
      ))}
    </group>
  )
}

/** A server rack hung upright: a dark case with server fronts on both faces. */
function ServerRack() {
  const front = useMemo(rackFace, [])
  return (
    <group position-z={-RACK.height / 2}>
      <mesh castShadow>
        <boxGeometry args={[RACK.depth, RACK.width, RACK.height]} />
        <Paint color={BOAT.case} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, side * (RACK.width / 2 + 0.01), 0]}
          rotation={[UPRIGHT, 0, side > 0 ? Math.PI : 0]}
        >
          <planeGeometry args={[RACK.depth - 0.08, RACK.height - 0.08]} />
          <Paint color={BOAT.rackFace} map={front} />
        </mesh>
      ))}
    </group>
  )
}

const LOADS = {
  rack: ServerRack,
  gpu: GraphicsCard,
  wafers: Wafers,
  quantum: QuantumComputer,
  dish: SatelliteDish,
  pcb: CircuitBoard,
  octobot: CarriedOctobot,
  crt: CrtMonitor,
}
export type Cargo = keyof typeof LOADS
/** Every kind of load, one to each crane in turn. */
export const CARGOES = Object.keys(LOADS) as Cargo[]

/** A crane's load. */
export function Freight({ cargo }: { cargo: Cargo }) {
  const Load = LOADS[cargo]
  return <Load />
}
