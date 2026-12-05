import { Html } from '@react-three/drei'
import { useMemo } from 'react'
import { ExtrudeGeometry } from 'three'
import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { massing } from '../street/buildingSections.ts'
import type { Part, Tier } from '../street/buildingSections.ts'
import type { Building } from '../street/types.ts'
import { centroid, toShape } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../rendering/pigment.ts'
import { TEXTURE } from './textures.ts'
import type { Surface } from '../rendering/surfaces.ts'

// Wall and trim pairings; the building id picks one so the choice is stable.
const SCHEMES: Record<Part, string>[] = [
  { wall: '#e9dcc0', band: PIGMENT.slate, roof: PIGMENT.jade },
  { wall: '#c9d3d2', band: PIGMENT.slate, roof: PIGMENT.slate },
  { wall: PIGMENT.glass, band: '#5f7f8c', roof: PIGMENT.slate },
  { wall: '#e3cfa8', band: PIGMENT.wood, roof: PIGMENT.jade },
  { wall: '#d8c7b6', band: PIGMENT.vermilion, roof: PIGMENT.slate },
]
const PARTS: Part[] = ['wall', 'band', 'roof']
// Photoreal optics: the glass scheme becomes curtain wall; the rest, the tiled
// facades of 1990s Shenzhen.
const SURFACE: Record<Part, (scheme: Record<Part, string>) => Surface> = {
  wall: (scheme) => (scheme.wall === PIGMENT.glass ? 'facade' : 'tiles'),
  band: () => 'metal',
  roof: () => 'concrete',
}

function prism({ ring, base, top }: Tier): BufferGeometry {
  const geometry = new ExtrudeGeometry(toShape(ring), { depth: top - base, bevelEnabled: false })
  return geometry.translate(0, 0, base)
}

/** One merged geometry per part, so a 70-storey tower is three draw calls, not hundreds. */
function build(building: Building): Record<Part, BufferGeometry | null> {
  const tiers = massing(building)
  const merge = (part: Part) => {
    const prisms = tiers.filter((tier) => tier.part === part).map(prism)
    return prisms.length ? mergeGeometries(prisms) : null
  }
  return { wall: merge('wall'), band: merge('band'), roof: merge('roof') }
}

function Massing({ building, labelled }: { building: Building; labelled: boolean }) {
  const geometry = useMemo(() => build(building), [building])
  const [x, y] = useMemo(() => centroid(building.footprint), [building])
  const scheme = SCHEMES[building.id % SCHEMES.length]
  return (
    <group>
      {PARTS.map(
        (part) =>
          geometry[part] && (
            <mesh key={part} geometry={geometry[part]} castShadow receiveShadow>
              {/* Extruded walls get UVs in metres, which is what the glass tile expects. */}
              <Paint
                color={scheme[part]}
                map={part === 'wall' ? TEXTURE.glass : undefined}
                surface={SURFACE[part](scheme)}
              />
            </mesh>
          ),
      )}
      {/* Hidden rather than unmounted: removing drei's Html overlay throws in React 19. */}
      {building.name && (
        <Html
          position={[x, y, building.height + 6]}
          center
          className="label"
          style={{ display: labelled ? undefined : 'none' }}
        >
          {building.name}
        </Html>
      )}
    </group>
  )
}

interface BuildingsProps {
  buildings: Building[]
  /** Labels are DOM overlays and show through walls, so walking mode turns them off. */
  labelled: boolean
}

export function Buildings({ buildings, labelled }: BuildingsProps) {
  return buildings.map((building) => (
    <Massing key={building.id} building={building} labelled={labelled} />
  ))
}
