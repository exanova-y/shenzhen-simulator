import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { apart, torus } from '../physics/index.ts'
import type { Plant, Species } from '../street/species.ts'
import { GROUNDCOVER } from '../chroma/gamut.ts'
import { FLORA } from './flora.ts'
import { mangroveParts } from './mangroveGeometry.ts'
import { prepare } from './models.ts'
import type { Part } from './models.ts'
import { Paint } from '../rendering/Paint.tsx'
import {
  DETAIL_RANGE,
  DETAIL_RANGE_TORUS,
  accents,
  fill,
  footing,
  level,
  shape,
} from './lodPlants.ts'
import type { Detail } from './lodPlants.ts'
import { TEXTURE } from './textures.ts'

const url = (species: Species) => `${import.meta.env.BASE_URL}models/${FLORA[species].model}`

/** Species with no model file, their parts built in code instead. */
const BUILT: Partial<Record<Species, () => Part[]>> = { mangrove: mangroveParts }

interface StandProps {
  species: Species
  plants: Plant[]
  detail: Detail
  /** the downloaded model, once it has arrived */
  parts?: Part[]
}

/**
 * Every plant of one species. Each thing a plant is made of (trunk, crown,
 * blossom, each mesh of the model) is one instanced mesh: its geometry is
 * held once and drawn at every plant in one call. Level 0 is trunk and ball,
 * level 1 adds accents, level 2 swaps the ball for the model; a plant changes
 * level by moving between the batches.
 */
function Stand({ species, plants, detail, parts }: StandProps) {
  const { crown, trunk, accent } = FLORA[species]
  const placed = useMemo(() => {
    const simple = shape(species)
    const spots = accents(species)
    return plants.map((plant) => {
      const base = footing(plant)
      const at = (local: (typeof spots)[number]) => base.clone().multiply(local)
      return {
        trunk: at(simple.trunk),
        crown: at(simple.crown),
        accents: spots.map(at),
        model: (parts ?? []).map((part) => at(part.matrix)),
      }
    })
  }, [species, plants, parts])

  const trunks = useRef<InstancedMesh>(null)
  const crowns = useRef<InstancedMesh>(null)
  const dots = useRef<InstancedMesh>(null)
  const models = useRef<(InstancedMesh | null)[]>([])
  const drawn = useRef('')

  useFrame(({ camera }) => {
    // Street x east / y north / z up is world x / −z / y (see Scene.tsx).
    const range = torus.cell ? DETAIL_RANGE_TORUS : DETAIL_RANGE
    const levels = plants.map(({ position: [x, y, z] }) =>
      level(
        detail,
        apart(camera.position.x - x, camera.position.y - z, camera.position.z + y, torus.cell),
        !!parts,
        range,
      ),
    )
    const state = levels.join('')
    if (state === drawn.current) return
    drawn.current = state
    const simple = placed.filter((_, i) => levels[i] < 2)
    fill(
      trunks.current,
      simple.map((plant) => plant.trunk),
    )
    fill(
      crowns.current,
      simple.map((plant) => plant.crown),
    )
    fill(
      dots.current,
      placed.filter((_, i) => levels[i] > 0).flatMap((plant) => plant.accents),
    )
    const modelled = placed.filter((_, i) => levels[i] === 2)
    models.current.forEach((batch, part) =>
      fill(
        batch,
        modelled.map((plant) => plant.model[part]),
      ),
    )
  })

  const blossom = species === 'bougainvillea'
  return (
    <>
      {trunk > 0 && (
        <instancedMesh ref={trunks} args={[undefined, undefined, plants.length]} castShadow>
          <cylinderGeometry args={[0.022, 0.03, 1, 7]} />
          <Paint color={GROUNDCOVER.trunk} />
        </instancedMesh>
      )}
      <instancedMesh ref={crowns} args={[undefined, undefined, plants.length]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        {/* Only blossom is drawn on; green crowns keep plain shading. */}
        <Paint color={crown} map={blossom && detail !== 0 ? TEXTURE.blossom : undefined} />
      </instancedMesh>
      {accent && (
        <instancedMesh ref={dots} args={[undefined, undefined, plants.length * accent.count]}>
          <icosahedronGeometry args={[1, 1]} />
          <Paint color={accent.color} />
        </instancedMesh>
      )}
      {parts?.map((part, i) => (
        <instancedMesh
          key={i}
          ref={(batch) => {
            models.current[i] = batch
          }}
          args={[part.geometry, part.material, plants.length]}
          userData={{ inkMaterial: part.ink }}
          // The geometry belongs to the cached model file; unmounting must not free it.
          dispose={null}
          castShadow
        />
      ))}
    </>
  )
}

function Modelled(props: StandProps) {
  const { scene } = useGLTF(url(props.species))
  const parts = useMemo(() => prepare(scene, FLORA[props.species]), [scene, props.species])
  return <Stand {...props} parts={parts} />
}

/** Every tree and shrub that has a species, at the chosen level of detail. */
export function GreenerySpecies({ plants, detail }: { plants: Plant[]; detail: Detail }) {
  const stands = useMemo(() => {
    const bySpecies = new Map<Species, Plant[]>()
    for (const plant of plants) {
      bySpecies.set(plant.species, [...(bySpecies.get(plant.species) ?? []), plant])
    }
    return [...bySpecies]
  }, [plants])
  return stands.map(([species, members]) => {
    const build = BUILT[species]
    if (build)
      return (
        <Stand key={species} species={species} plants={members} detail={detail} parts={build()} />
      )
    return (
      // While the file downloads, the simple shapes stand in.
      <Suspense
        key={species}
        fallback={<Stand species={species} plants={members} detail={detail} />}
      >
        <Modelled species={species} plants={members} detail={detail} />
      </Suspense>
    )
  })
}
