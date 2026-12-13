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
import { PIGMENT } from '../chroma/palette.ts'
import { BUILDINGS, BUILDINGS_INK } from '../chroma/gamut.ts'
import { V2 } from '../rendering/regime.ts'
import { TEXTURE } from './textures.ts'
import type { Surface } from '../rendering/surfaces.ts'

// Wall, band and roof colours per scheme (chroma/environs.ts): the ink look builds the city as
// glass pavilions, pastel panes in pale frames; v2 keeps the sunset renders.
const SCHEMES = V2 ? BUILDINGS : BUILDINGS_INK
const PARTS: Part[] = ['wall', 'band', 'roof']
// V2 optics: the glass scheme becomes curtain wall; the rest, white render (Plaster002)
// washed with the scheme colour. In the ink look every wall is glass (rendering/vitreous.ts).
const SURFACE: Record<Part, (scheme: Record<Part, string>) => Surface> = {
  wall: (scheme) => (!V2 || scheme.wall === PIGMENT.glass ? 'facade' : 'plaster'),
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
            // A see-through wall casts no shadow: a solid tower of shade under a glass tower reads
            // as a mistake. Its floor bands and roof still do, so the massing keeps a footprint.
            <mesh
              key={part}
              geometry={geometry[part]}
              castShadow={V2 || part !== 'wall'}
              receiveShadow
            >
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
