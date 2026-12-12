import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'
import { APRON, BLACK, BODY, BRIGHT, CRATE_BOX, HEADLIGHT, TAILLIGHT, type Kit } from './chassis.ts'

const { ink: INK, steel: STEEL, lamp: LAMP, tail: TAIL, quilt: QUILT, crate: CRATE } = CHROMA.moped

/**
 * A Shenzhen commuter e-moped (电动车) in street metres, facing +x, tyres touching z = 0:
 * about 1.75 m long, bars at 1.13 m. Five draw calls bare, six with a kit.
 */
export function Moped({ paint, kit }: { paint: string; kit: Kit }) {
  return (
    <group>
      <mesh geometry={BODY} castShadow>
        <Paint color={paint} />
      </mesh>
      <mesh geometry={BLACK} castShadow>
        <Paint color={INK} />
      </mesh>
      <mesh geometry={BRIGHT}>
        <Paint color={STEEL} />
      </mesh>
      <mesh geometry={HEADLIGHT}>
        <Paint color={LAMP} />
      </mesh>
      <mesh geometry={TAILLIGHT}>
        <Paint color={TAIL} />
      </mesh>
      {kit === 'crate' && (
        <mesh geometry={CRATE_BOX} castShadow>
          <Paint color={CRATE} />
        </mesh>
      )}
      {kit === 'apron' && (
        <mesh geometry={APRON} castShadow>
          <Paint color={QUILT} />
        </mesh>
      )}
    </group>
  )
}
