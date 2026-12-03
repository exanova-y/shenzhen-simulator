import { Detailed, useGLTF } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { seeded } from '../street/polygon.ts'
import type { Plant, Species } from '../street/species.ts'
import { DETAIL_RANGE, FLORA } from './flora.ts'
import type { Detail } from './flora.ts'
import { prepare } from './models.ts'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'
import { TEXTURE } from './textures.ts'

const url = (species: Species) => `${import.meta.env.BASE_URL}models/${FLORA[species].model}`

// Everything below is drawn in a unit frame: z up, the plant exactly 1 tall.

/** Blossoms or fruit on the crown's surface, the same every load. */
function Accents({ species }: { species: Species }) {
  const { accent, trunk, spread } = FLORA[species]
  const spots = useMemo(() => {
    if (!accent) return []
    const random = seeded(species.length * 31)
    return Array.from({ length: accent.count }, () => {
      const around = random() * Math.PI * 2
      const up = (random() - 0.35) * 1.2
      // The models' crowns are slimmer than the simple ball, so sit accents inside it.
      const reach = spread * 0.7 * Math.cos(up)
      const crownHeight = (1 - trunk) / 2
      return [
        reach * Math.cos(around),
        reach * Math.sin(around),
        trunk + crownHeight * (1 + Math.sin(up)),
      ] as const
    })
  }, [accent, species, spread, trunk])
  if (!accent) return null
  return spots.map((spot, i) => (
    <mesh key={i} position={spot} scale={accent.size}>
      <icosahedronGeometry args={[1, 1]} />
      <Paint color={accent.color} />
    </mesh>
  ))
}

/** Levels 0 and 1: a trunk and a ball, as a child draws a tree. */
function Shape({ species, textured }: { species: Species; textured: boolean }) {
  const { crown, trunk, spread } = FLORA[species]
  const crownHeight = (1 - trunk) / 2
  const blossom = species === 'bougainvillea'
  return (
    <>
      {trunk > 0 && (
        <mesh position-z={trunk / 2} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.022, 0.03, trunk, 7]} />
          <Paint color={PIGMENT.wood} />
        </mesh>
      )}
      <mesh position-z={trunk + crownHeight} scale={[spread, spread, crownHeight]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <Paint
          color={crown}
          // Only blossom is drawn on; green crowns keep plain shading.
          map={textured && blossom ? TEXTURE.blossom : undefined}
        />
      </mesh>
      {textured && <Accents species={species} />}
    </>
  )
}

/** Level 2: the downloaded model, plus accents the model lacks. */
function Model({ species }: { species: Species }) {
  const { scene } = useGLTF(url(species))
  const object = useMemo(() => prepare(scene, FLORA[species]), [scene, species])
  return (
    <>
      <primitive object={object} />
      <Accents species={species} />
    </>
  )
}

function Specimen({ plant, detail }: { plant: Plant; detail: Detail }) {
  const { species } = plant
  const model = (
    // While the file downloads, the textured shape stands in.
    <Suspense fallback={<Shape species={species} textured />}>
      <Model species={species} />
    </Suspense>
  )
  return (
    <group position={plant.position} rotation-z={plant.turn} scale={plant.height}>
      {detail === 'auto' ? (
        <Detailed distances={[0, ...DETAIL_RANGE]}>
          <group>{model}</group>
          <group>
            <Shape species={species} textured />
          </group>
          <group>
            <Shape species={species} textured={false} />
          </group>
        </Detailed>
      ) : detail === 2 ? (
        model
      ) : (
        <Shape species={species} textured={detail === 1} />
      )}
    </group>
  )
}

/** Every tree and shrub that has a species, at the chosen level of detail. */
export function Plants({ plants, detail }: { plants: Plant[]; detail: Detail }) {
  return plants.map((plant, i) => <Specimen key={i} plant={plant} detail={detail} />)
}
