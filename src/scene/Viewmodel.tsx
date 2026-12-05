import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import type { Item } from '../street/economics.ts'

// Each model in metres-ish units sized to fill the held view, not to life: a phone and a
// graphics card are both drawn about one unit tall, as a held item fills the corner whatever it is.
const ALU = { color: '#c9ccd1', metalness: 0.85, roughness: 0.3 }
const GLASS = { color: '#0d0f12', metalness: 0.2, roughness: 0.08 }
const PCB = { color: '#1f6b3a', roughness: 0.55 }
const GOLD = { color: '#d4a62a', metalness: 0.9, roughness: 0.25 }
const BLACK = { color: '#15181c', roughness: 0.5 }

/** An iPhone-like slab, screen towards the walker: glass face, lit screen, the notch. */
function Phone() {
  return (
    <group>
      <RoundedBox args={[0.5, 1, 0.06]} radius={0.06} smoothness={4}>
        <meshStandardMaterial {...ALU} />
      </RoundedBox>
      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[0.44, 0.92]} />
        <meshStandardMaterial {...GLASS} emissive="#3a6f9a" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0, 0.43, 0.033]}>
        <planeGeometry args={[0.16, 0.035]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
    </group>
  )
}

/** A bare graphics card seen from the fan side: shroud, two fans, gold edge, bracket. */
function Card() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <boxGeometry args={[1.3, 0.55, 0.12]} />
        <meshStandardMaterial color="#2b2f36" metalness={0.5} roughness={0.4} />
      </mesh>
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, 0, 0.065]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.02, 24]} />
          <meshStandardMaterial {...BLACK} />
        </mesh>
      ))}
      <mesh position={[0.05, -0.3, 0]}>
        <boxGeometry args={[0.8, 0.06, 0.03]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[-0.66, 0, 0]}>
        <boxGeometry args={[0.03, 0.62, 0.14]} />
        <meshStandardMaterial {...ALU} />
      </mesh>
    </group>
  )
}

/** A precision driver: orange handle, steel shaft. */
function Screws() {
  return (
    <group rotation={[0, 0, -0.3]}>
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[0.09, 0.08, 0.6, 16]} />
        <meshStandardMaterial color="#e8590c" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.45, 8]} />
        <meshStandardMaterial {...ALU} />
      </mesh>
    </group>
  )
}

/** A flat slab of `size`, for the parts a phone comes apart into. */
function Slab({
  size,
  material,
  children,
}: {
  size: [number, number, number]
  material: object
  children?: ReactNode
}) {
  return (
    <group>
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial {...material} />
      </mesh>
      {children}
    </group>
  )
}

const PARTS: Partial<Record<Item, () => ReactNode>> = {
  oled: () => <Slab size={[0.46, 0.94, 0.015]} material={{ ...GLASS, emissive: '#12202b' }} />,
  board: () => (
    <Slab size={[0.3, 0.7, 0.03]} material={PCB}>
      <mesh position={[0, 0.1, 0.025]}>
        <boxGeometry args={[0.14, 0.14, 0.02]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
    </Slab>
  ),
  camera: () => (
    <Slab size={[0.36, 0.36, 0.06]} material={BLACK}>
      {[-0.08, 0.08].map((y) => (
        <mesh key={y} position={[0, y, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.04, 20]} />
          <meshStandardMaterial {...GLASS} />
        </mesh>
      ))}
    </Slab>
  ),
  chassis: () => <Slab size={[0.5, 1, 0.05]} material={ALU} />,
  battery: () => <Slab size={[0.34, 0.62, 0.05]} material={{ color: '#2a2a2e', roughness: 0.7 }} />,
  coil: () => (
    <mesh>
      <torusGeometry args={[0.24, 0.04, 12, 40]} />
      <meshStandardMaterial color="#b8733a" metalness={0.8} roughness={0.35} />
    </mesh>
  ),
  sensors: () => <Slab size={[0.4, 0.12, 0.03]} material={PCB} />,
}

/** The 3D model of `item` as held up to the walker's view. */
export function Viewmodel({ item }: { item: Item }) {
  if (item === 'phone') return <Phone />
  if (item === 'gpu') return <Card />
  if (item === 'screws') return <Screws />
  return <>{PARTS[item]?.()}</>
}
