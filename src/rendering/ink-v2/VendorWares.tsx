import { useMemo } from 'react'
import { BoxGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Display, Ware } from '../../street/vendors.ts'
import { Batch } from '../../scene/Batch.tsx'
import type { Placement } from '../../scene/Batch.tsx'
import { BenchOscilloscope } from './benchOscilloscope.tsx'
import { laminate } from './flotillaCanvases.ts'
import { Lithostepper } from './lithostepper.tsx'
import { Hovering, Quadcopter } from '../../scene/quadcopter.tsx'
import { Paint } from '../Paint.tsx'
import { CHROMA } from '../../chroma/gamut.ts'

const W = CHROMA.sundries
// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
// Metres: the slatted crate a ware is set on to be seen from the bank.
const CRATE = { side: 0.5, height: 0.45 }
// A parked drone stands on its landing gear, this far above what it is set on.
const SKIDS = 0.06

/** A reel of enamelled wire: copper core showing between two black flanges. */
function Spool() {
  return (
    <group position-z={0.12} rotation-x={UPRIGHT}>
      <mesh castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.2, 14]} />
        <Paint color={W.copper} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.112, 0.112, 0.05, 14]} />
        <Paint color={W.enamel} />
      </mesh>
      {[-0.11, 0.11].map((y) => (
        <mesh key={y} position-y={y}>
          <cylinderGeometry args={[0.16, 0.16, 0.02, 14]} />
          <Paint color={W.flange} />
        </mesh>
      ))}
    </group>
  )
}

/** A bare circuit board stood on its edge, front +x. */
function Board() {
  return (
    <mesh position-z={0.15} castShadow>
      <boxGeometry args={[0.02, 0.42, 0.3]} />
      <Paint color={W.boardFace} map={laminate()} />
    </mesh>
  )
}

/** One of each ware, at its own origin, front +x, z up from what it stands on. */
export function WareModel({ ware }: { ware: Ware }) {
  switch (ware) {
    case 'quadcopter':
      return (
        <group position-z={SKIDS}>
          <Quadcopter />
        </group>
      )
    case 'oscilloscope':
      return <BenchOscilloscope />
    case 'stepper':
      return <Lithostepper />
    case 'spool':
      return <Spool />
    case 'board':
      return <Board />
  }
}

const CUBE = new BoxGeometry(1, 1, 1)

/**
 * Everything set out for sale on the deck (z = 0 here): wares on crates or the boards,
 * propped boards leaning back, and the drones flying their demonstration loops. The crates
 * are one batch, a single draw call.
 */
export function Stalls({ displays }: { displays: Display[] }) {
  const crates = useMemo<Placement[]>(
    () =>
      displays
        .filter((d) => d.crated)
        .map(({ at, turn }) => ({
          matrix: new Matrix4().compose(
            new Vector3(at[0], at[1], CRATE.height / 2),
            new Quaternion().setFromEuler(new Euler(0, 0, turn)),
            new Vector3(CRATE.side, CRATE.side, CRATE.height),
          ),
        })),
    [displays],
  )
  return (
    <group>
      <Batch items={crates} castShadow receiveShadow>
        <primitive object={CUBE} attach="geometry" />
        <Paint color={CHROMA.vendorSampan.crate} />
      </Batch>
      {displays.map((d, i) =>
        d.hover !== undefined ? (
          <Hovering key={i} at={[d.at[0], d.at[1], d.hover]} phase={d.turn} />
        ) : (
          <group
            key={i}
            position={[d.at[0], d.at[1], d.crated ? CRATE.height : 0]}
            rotation={[0, -(d.lean ?? 0), d.turn, 'ZYX']}
          >
            <WareModel ware={d.ware} />
          </group>
        ),
      )}
    </group>
  )
}
