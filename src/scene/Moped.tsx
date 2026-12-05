import { Paint } from '../rendering/Paint.tsx'
import { APRON, BLACK, BODY, BRIGHT, CRATE_BOX, HEADLIGHT, TAILLIGHT, type Kit } from './chassis.ts'

const INK = '#15161a'
const STEEL = '#9a9ca3'
const LAMP = '#fff1b8'
const TAIL = '#d8322a'
const QUILT = '#2a3348'
const CRATE = '#e9e6de'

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
