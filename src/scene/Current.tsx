import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import type { Substation } from '../physics/substation.ts'
import type { Point } from '../street/types.ts'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'

const PULSES = 3 // per conduit
const CONDUIT = 0.07 // m square
// Pulses per second along a conduit per watt, and the least: fast enough to read as current at once.
const PACE = { base: 0.35, perWatt: 1 / 1500, most: 2.5 }
const SEGMENTS = 5 // in a cabinet's gauge
const LIVE = 5 // W below which nothing is shown flowing
// Flywheel turns per second per watt: a kilowatt spins it about once a second.
const SPIN = 1 / 160

/**
 * A conduit along the roof from `from` to `to`, with bright pulses running
 * toward `to` while `watts()` is above a trickle: the solar row's or the
 * generator's current made visible.
 */
export function Flow({
  from,
  to,
  deck,
  watts,
  bright = false,
}: {
  from: Point
  to: Point
  deck: number
  watts: () => number
  bright?: boolean
}) {
  const pulses = useRef<(Mesh | null)[]>([])
  const phase = useRef(0)
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dy)
  useFrame((_, delta) => {
    const w = watts()
    phase.current += Math.min(delta, 0.1) * Math.min(PACE.most, PACE.base + w * PACE.perWatt)
    pulses.current.forEach((pulse, i) => {
      if (!pulse) return
      pulse.visible = w > LIVE
      const s = (phase.current + i / PULSES) % 1
      pulse.position.set(from[0] + dx * s, from[1] + dy * s, deck + CONDUIT)
    })
  })
  return (
    <>
      <mesh
        position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, deck + CONDUIT / 2]}
        rotation-z={Math.atan2(dy, dx)}
      >
        <boxGeometry args={[length, CONDUIT, CONDUIT]} />
        <Paint color={PIGMENT.ink} />
      </mesh>
      {Array.from({ length: PULSES }, (_, i) => (
        <mesh key={i} ref={(m) => void (pulses.current[i] = m)} visible={false}>
          <boxGeometry args={[0.16, 0.12, 0.12]} />
          {/* Unlit, so the current glows even in the panels' shadow. */}
          <meshBasicMaterial color={bright ? '#ffd23f' : '#7fe0ff'} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

/**
 * The generator at a low mast: a drum round the post, driven by the arrester
 * sheave, with a flywheel that turns with the power and a lamp that lights
 * while it charges.
 */
export function Generator({ at, deck, watts }: { at: Point; deck: number; watts: () => number }) {
  const wheel = useRef<Group>(null)
  const lamp = useRef<Mesh>(null)
  useFrame((_, delta) => {
    const w = watts()
    if (wheel.current) wheel.current.rotation.z += Math.min(delta, 0.1) * w * SPIN * Math.PI * 2
    if (lamp.current) lamp.current.visible = w > LIVE
  })
  return (
    <group position={[at[0], at[1], deck]}>
      <mesh position-z={0.45} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.6, 14]} />
        <Paint color={PIGMENT.jade} />
      </mesh>
      <group ref={wheel} position-z={0.8}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.42, 0.42, 0.07, 18]} />
          <Paint color={PIGMENT.granite} />
        </mesh>
        {/* Spokes, so the turning shows. */}
        {[0, Math.PI / 2].map((a) => (
          <mesh key={a} position-z={0.045} rotation-z={a}>
            <boxGeometry args={[0.8, 0.07, 0.03]} />
            <Paint color={PIGMENT.vermilion} />
          </mesh>
        ))}
      </group>
      <mesh ref={lamp} position-z={0.95} visible={false}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
    </group>
  )
}

/** A cabinet's charge: lit segments bottom up, the top one blinking while current comes in. */
export function Gauge({
  station,
  index,
  at,
}: {
  station: Substation
  index: number
  at: [number, number, number]
}) {
  const cells = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const lit = Math.ceil(station.grid.charge(index) * SEGMENTS)
    const charging = station.grid.power(index) > LIVE
    cells.current.forEach((cell, k) => {
      if (!cell) return
      const top = k === lit - 1
      cell.visible = k < lit && !(top && charging && Math.sin(clock.elapsedTime * 8) < 0)
    })
  })
  return (
    <group position={at}>
      <mesh>
        <boxGeometry args={[0.02, 0.14, SEGMENTS * 0.1 + 0.04]} />
        <Paint color={PIGMENT.ink} />
      </mesh>
      {Array.from({ length: SEGMENTS }, (_, k) => (
        <mesh
          key={k}
          ref={(m) => void (cells.current[k] = m)}
          position={[0.012, 0, (k - (SEGMENTS - 1) / 2) * 0.1]}
        >
          <boxGeometry args={[0.01, 0.1, 0.07]} />
          <meshBasicMaterial color={k === 0 ? '#ff6b3d' : '#7dff3a'} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
