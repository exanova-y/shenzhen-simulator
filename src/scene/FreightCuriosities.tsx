// The rest of what the crane kites carry, besides racks and graphics cards (Freight.tsx): silicon
// wafers, a quantum computer, a satellite dish, a circuit board, an octobot and a CRT monitor.
// Each hangs down from the beak (z 0 at its top), larger than life as the crane is.
import { useEffect, useMemo, useRef } from 'react'
import { LatheGeometry, MeshBasicMaterial, Vector2 } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'
import { board, canvas, rgba } from './hardware.ts'
import { OctobotBody, type Pose } from './octobotAnatomy.tsx'

const HUE = CHROMA.freight
// Cylinders are built along y; a quarter turn about x stands them along z.
const UPRIGHT = Math.PI / 2

/** A stack of three wafers, each face a grid of dies. */
export function Wafers() {
  const dies = useMemo(
    () =>
      canvas(256, 256, (pen) => {
        pen.fillStyle = HUE.wafer
        pen.fillRect(0, 0, 256, 256)
        pen.strokeStyle = rgba(HUE.waferDie, 0.8)
        for (let k = 8; k < 256; k += 20) {
          pen.strokeRect(k, 0, 0, 256)
          pen.strokeRect(0, k, 256, 0)
        }
      }),
    [],
  )
  // Hung upright by its rim (the cylinder's axis level), so its face shows rather than its edge.
  return (
    <group position-z={-0.5}>
      {[-0.05, 0, 0.05].map((y) => (
        <mesh key={y} position-y={y}>
          <cylinderGeometry args={[0.5, 0.5, 0.02, 48]} />
          <Paint color={HUE.wafer} map={dies} />
        </mesh>
      ))}
    </group>
  )
}

/** A dilution refrigerator's chandelier: gilded plates narrowing downward, copper lines between. */
export function QuantumComputer() {
  const plates = [0.55, 0.45, 0.36, 0.27, 0.18]
  return (
    <group>
      {plates.map((r, k) => (
        <mesh key={r} position-z={-0.1 - k * 0.32} rotation-x={UPRIGHT}>
          <cylinderGeometry args={[r, r, 0.06, 32]} />
          <Paint color={HUE.gold} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((k) => (
        <mesh
          key={k}
          position={[Math.cos(k * UPRIGHT) * 0.15, Math.sin(k * UPRIGHT) * 0.15, -0.75]}
          rotation-x={UPRIGHT}
        >
          <cylinderGeometry args={[0.025, 0.025, 1.3, 6]} />
          <Paint color={HUE.coax} />
        </mesh>
      ))}
    </group>
  )
}

const BOWL = new LatheGeometry(
  Array.from({ length: 12 }, (_, k) => new Vector2((k / 11) * 0.9, ((k / 11) * 0.9) ** 2 / 1.2)),
  32,
)

// The bowl is y = r² / 1.2, so its focus, where the horn sits, is 1.2 / 4 = 0.3 m out.
const FOCUS = 0.3

/** A satellite dish facing forward, its feed arm reaching out to a horn at the focus. */
export function SatelliteDish() {
  return (
    <group position-z={-0.9}>
      {/* The lathe's axis is y; turned to face along +x. */}
      <mesh geometry={BOWL} rotation-z={-UPRIGHT}>
        <Paint color={HUE.dish} doubleSided />
      </mesh>
      <mesh position={[FOCUS / 2, 0, 0]} rotation-z={UPRIGHT}>
        <cylinderGeometry args={[0.025, 0.025, FOCUS, 6]} />
        <Paint color={HUE.feed} />
      </mesh>
      <mesh position={[FOCUS, 0, 0]} rotation-z={UPRIGHT}>
        <cylinderGeometry args={[0.06, 0.1, 0.16, 12]} />
        <Paint color={HUE.feed} />
      </mesh>
    </group>
  )
}

/** A bare circuit board, hung upright so its face shows. */
export function CircuitBoard() {
  const face = useMemo(board, [])
  return (
    <mesh position-z={-0.42}>
      <boxGeometry args={[1.2, 0.04, 0.84]} />
      <Paint color={CHROMA.boats.boardFace} map={face} />
    </mesh>
  )
}

// cm → m: an octobot 1.2 m across its arms, a little smaller than those loose in the street.
const OCTO_SCALE = 0.04
const OCTO_TOP = 9.4 // cm from the body's floor to the top of its head

/** An octobot carried by the head, arms hanging. */
export function CarriedOctobot() {
  const pose = useRef<Pose>(null)
  useEffect(() => {
    for (let arm = 0; arm < 8; arm++) pose.current?.curl(arm, -0.7)
  }, [])
  // Built y up; a quarter turn about x stands it in the street's z up.
  return (
    <group position-z={-OCTO_TOP * OCTO_SCALE} rotation-x={UPRIGHT} scale={OCTO_SCALE}>
      <OctobotBody ref={pose} />
    </group>
  )
}

// Unlit, so the screen glows wherever it is carried.
const phosphor = new MeshBasicMaterial({ color: HUE.crtScreen, toneMapped: false })

/** A beige CRT monitor: a deep case tapering back from a glowing screen. */
export function CrtMonitor() {
  return (
    <group position-z={-0.36}>
      <mesh>
        <boxGeometry args={[0.8, 0.5, 0.7]} />
        <Paint color={HUE.crtCase} />
      </mesh>
      <mesh position-y={0.4}>
        <boxGeometry args={[0.5, 0.35, 0.45]} />
        <Paint color={HUE.crtCase} />
      </mesh>
      {/* The screen on the front face (−y). */}
      <mesh position-y={-0.252} rotation-x={UPRIGHT} material={phosphor}>
        <planeGeometry args={[0.62, 0.5]} />
      </mesh>
    </group>
  )
}
