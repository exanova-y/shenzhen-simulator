import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useSyncExternalStore } from 'react'
import type { Group } from 'three'
import './activeItem.css'
import { Viewmodel } from './scene/Viewmodel.tsx'
import { custody } from './street/jensenAwareness.ts'
import { hand } from './street/hand.ts'
import { NAMES, type Item } from './street/economics.ts'

const SKIN = '#d9a77c'
const RAISE = 0.25 // s for a newly picked item to come up from below the frame
const DROP = 1.6 // how far below its rest it starts

/**
 * The walker's hand, as simple as the cutout crowd's: a ball of a fist on top
 * of a sleeve, gripping the item's lower end from the right.
 */
function Fist() {
  return (
    <group position={[0.2, -0.5, 0.08]} rotation={[0, 0, 0.35]}>
      <mesh>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} />
      </mesh>
      {/* The sleeve: a cuff band, then the forearm running off the bottom of the frame. */}
      <mesh position={[0, -0.24, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 20]} />
        <meshStandardMaterial color="#1d2633" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.68, 0]}>
        <cylinderGeometry args={[0.19, 0.23, 0.8, 20]} />
        <meshStandardMaterial color="#2f3a4a" roughness={0.9} />
      </mesh>
    </group>
  )
}

/**
 * The held item, tipped towards the walker; it rises into view when picked and
 * sways a little as if carried at a walk.
 */
function Grip({ item }: { item: Item }) {
  const group = useRef<Group>(null)
  const since = useRef<number | null>(null)
  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    const t = clock.elapsedTime
    since.current ??= t
    const k = Math.min(1, (t - since.current) / RAISE)
    const ease = 1 - (1 - k) ** 3
    g.position.y = -DROP * (1 - ease) + Math.sin(t * 1.7) * 0.02
    g.rotation.z = 0.12 + Math.sin(t * 0.85) * 0.015
  })
  return (
    <group ref={group} rotation={[-0.25, -0.35, 0.12]}>
      <Viewmodel item={item} />
      <Fist />
    </group>
  )
}

/**
 * What the walker holds, in the bottom-right corner: the item in the selected
 * slot (hand.ts) as a small 3D model in its own canvas, so it is drawn over the
 * street whatever regime the street is rendered in. Nothing when the hand is empty.
 */
export function Held() {
  const { holdings } = useSyncExternalStore(custody.subscribe, () => custody.situation)
  useSyncExternalStore(hand.subscribe, () => hand.slot)
  const item = hand.holding(holdings.stock)
  if (!item) return null
  return (
    <figure className="held" aria-label={`In hand: ${NAMES[item]}`}>
      <Canvas camera={{ position: [0, 0, 2.6], fov: 35 }} dpr={[1, 2]} gl={{ alpha: true }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[2, 3, 4]} intensity={2.2} />
        <directionalLight position={[-3, -1, 2]} intensity={0.6} color="#9fd8ff" />
        {/* Keyed on the item: a new pick remounts, so it rises into view afresh. */}
        <Grip key={item} item={item} />
      </Canvas>
      <figcaption>{NAMES[item]}</figcaption>
    </figure>
  )
}
