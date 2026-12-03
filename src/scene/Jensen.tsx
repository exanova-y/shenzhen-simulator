import { Paint } from './Paint.tsx'

const LEATHER = '#1b1b1f'
const SKIN = '#f0c8a0'
const HAIR = '#cfcfcc'
const INK = '#15161a'

// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const EYES = [-0.11, 0.11]

/**
 * Jensen Huang as a paper-cutout cartoon: a head as big as the body, eyes
 * that touch, mitten hands. What makes him recognisable is the kit — swept
 * grey hair, rectangular glasses, black leather jacket, a graphics card in
 * hand. About 1.5 m tall, standing at the origin, facing +x, z up.
 */
export function Jensen() {
  return (
    <group>
      {[-0.13, 0.13].map((y) => (
        <group key={y}>
          <mesh position={[0.05, y, 0.04]} scale={[0.17, 0.12, 0.05]}>
            <icosahedronGeometry args={[1, 1]} />
            <Paint color={INK} />
          </mesh>
          <mesh position={[0, y, 0.17]}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <Paint color="#24252c" />
          </mesh>
        </group>
      ))}

      {/* Jacket: wider at the hem, as the cutouts' coats are. */}
      <mesh position={[0, 0, 0.53]} rotation-x={UPRIGHT} castShadow>
        <cylinderGeometry args={[0.24, 0.33, 0.56, 12]} />
        <Paint color={LEATHER} />
      </mesh>
      <mesh position={[0.29, 0, 0.5]}>
        <boxGeometry args={[0.02, 0.025, 0.46]} />
        <Paint color="#8d9096" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.22, side * 0.1, 0.77]} rotation-x={side * 0.5}>
          <boxGeometry args={[0.07, 0.17, 0.05]} />
          <Paint color="#2c2c33" />
        </mesh>
      ))}

      {/* Left arm at his side. */}
      <mesh position={[0, 0.33, 0.55]} rotation-x={UPRIGHT + 0.25}>
        <cylinderGeometry args={[0.075, 0.085, 0.36, 8]} />
        <Paint color={LEATHER} />
      </mesh>
      <mesh position={[0, 0.39, 0.36]}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={SKIN} />
      </mesh>

      {/* Right arm held out, showing the card. */}
      <mesh position={[0.17, -0.31, 0.66]} rotation-z={UPRIGHT}>
        <cylinderGeometry args={[0.075, 0.085, 0.36, 8]} />
        <Paint color={LEATHER} />
      </mesh>
      <mesh position={[0.37, -0.31, 0.66]}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={SKIN} />
      </mesh>
      <group position={[0.4, -0.31, 0.84]}>
        <mesh>
          <boxGeometry args={[0.07, 0.42, 0.2]} />
          <Paint color="#2b2d31" />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.02, 0.36, 0.14]} />
          <Paint color="#76b900" />
        </mesh>
        {[-0.09, 0.09].map((y) => (
          <mesh key={y} position={[0.055, y, 0]} rotation-z={UPRIGHT}>
            <cylinderGeometry args={[0.055, 0.055, 0.015, 10]} />
            <Paint color={INK} />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0, 1.16]} scale={[0.36, 0.42, 0.38]} castShadow>
        <icosahedronGeometry args={[1, 3]} />
        <Paint color={SKIN} />
      </mesh>
      {/* Hair: a cap over the crown and back, and a fringe swept to one side. */}
      <mesh position={[-0.05, 0, 1.25]} scale={[0.37, 0.435, 0.34]}>
        <icosahedronGeometry args={[1, 3]} />
        <Paint color={HAIR} />
      </mesh>
      <mesh position={[0.2, 0.06, 1.47]} rotation-x={-0.25} scale={[0.2, 0.3, 0.1]}>
        <icosahedronGeometry args={[1, 2]} />
        <Paint color={HAIR} />
      </mesh>

      {EYES.map((y) => (
        <group key={y} position={[0.33, y, 1.2]}>
          <mesh scale={[0.05, 0.11, 0.12]}>
            <icosahedronGeometry args={[1, 2]} />
            <Paint color="#ffffff" />
          </mesh>
          <mesh position={[0.045, -Math.sign(y) * 0.03, 0]}>
            <icosahedronGeometry args={[0.02, 1]} />
            <Paint color={INK} />
          </mesh>
          {/* Four-sided torus turned a quarter: a rectangular spectacle frame. */}
          <mesh position={[0.04, 0, 0]} rotation={[0, UPRIGHT, Math.PI / 4]} scale={[1.05, 0.9, 1]}>
            <torusGeometry args={[0.15, 0.014, 5, 4]} />
            <Paint color={INK} />
          </mesh>
          <mesh position={[0.02, 0, 0.17]} rotation-x={Math.sign(y) * 0.18}>
            <boxGeometry args={[0.03, 0.15, 0.022]} />
            <Paint color="#8b8b88" />
          </mesh>
        </group>
      ))}
      {/* A small, pleased smile. */}
      <mesh position={[0.345, 0, 0.98]}>
        <boxGeometry args={[0.02, 0.15, 0.018]} />
        <Paint color={INK} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.34, side * 0.085, 0.992]} rotation-x={side * 0.7}>
          <boxGeometry args={[0.02, 0.05, 0.018]} />
          <Paint color={INK} />
        </mesh>
      ))}
    </group>
  )
}
