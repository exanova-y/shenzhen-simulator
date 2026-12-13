import { withoutGlow } from '../rendering/ink/foliageGlow.ts'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { torus } from '../physics/index.ts'
import type { Plant, Species } from '../street/species.ts'
import { GROUNDCOVER } from '../chroma/gamut.ts'
import { FLORA } from './flora.ts'
import { mangroveParts } from './mangroveGeometry.ts'
import { OPTICS } from '../rendering/regime.ts'
import { TreeModels } from '../rendering/default/TreeModels.tsx'
import { TreeLighting } from '../rendering/default/TreeLighting.tsx'
import {
  closeTrunks,
  fillModel,
  litTree,
  standsFor,
  type TreePart,
} from '../rendering/default/treeBatches.ts'
import { HabitatTrees } from '../rendering/default/HabitatTrees.tsx'
import { canopy } from './canopy.ts'
import { exposedPlant } from './leafExposure.ts'
import { unlined, unlinedMaterial, type Part } from './models.ts'
import { Paint } from '../rendering/Paint.tsx'
import { accents, fill, footing, habitatFallback, plantLevels, shape } from './lodPlants.ts'
import type { Detail } from './lodPlants.ts'
import { TEXTURE } from './textures.ts'

const url = (species: Species) => `${import.meta.env.BASE_URL}models/${FLORA[species].model}`

// Trunks and the simple crowns go without ink lines, as the leaves do (models.ts).
const BARE = { castShadow: true, receiveShadow: true, userData: { inkMaterial: unlined } }
const treeBare = { ...BARE, userData: { inkMaterial: withoutGlow(unlinedMaterial()) } }
const CANOPY = canopy()

/** Species with no model file, their parts built in code instead. */
const BUILT: Partial<Record<Species, () => Part[]>> = { mangrove: mangroveParts }

interface StandProps {
  species: Species
  plants: Plant[]
  detail: Detail
  /** the downloaded model, once it has arrived */
  parts?: TreePart[]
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
  const lit = litTree(plants[0])
  const habitat = habitatFallback(species, detail, OPTICS === 'ink')
  const placed = useMemo(() => {
    const simple = shape(species)
    const spots = accents(species)
    return plants.map((plant) => {
      const base = footing(plant)
      const at = (local: (typeof spots)[number]) => base.clone().multiply(local)
      return {
        base,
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
    const levels = plantLevels(plants, detail, camera.position, torus.cell, !!parts)
    const close = lit ? closeTrunks(plants, levels, camera.position, torus.cell) : []
    const state = detail + ':' + levels.join('') + close.join('')
    if (state === drawn.current) return
    drawn.current = state
    const simple = placed.filter((_, i) => levels[i] < 2)
    fill(
      trunks.current,
      simple.map((plant) => plant.trunk),
    )
    fill(
      crowns.current,
      simple.map((plant) => (habitat ? plant.base : plant.crown)),
    )
    fill(
      dots.current,
      placed.filter((_, i) => levels[i] > 0).flatMap((plant) => plant.accents),
    )
    models.current.forEach((batch, part) =>
      fillModel(batch, parts?.[part]?.barkRange, levels, close, (i) => placed[i].model[part]),
    )
  })

  const bare = lit ? treeBare : BARE
  const blossom = species === 'bougainvillea'
  return (
    <>
      {!habitat && trunk > 0 && (
        <instancedMesh ref={trunks} args={[undefined, undefined, plants.length]} {...bare}>
          <cylinderGeometry args={[0.022, 0.03, 1, 7]} />
          {lit && detail === 1 ? (
            <TreeLighting color={GROUNDCOVER.trunk} trunk />
          ) : (
            <Paint color={GROUNDCOVER.trunk} />
          )}
        </instancedMesh>
      )}
      {habitat ? (
        <HabitatTrees
          lit={lit}
          species={species}
          count={plants.length}
          batch={crowns}
          ink={bare.userData.inkMaterial}
        />
      ) : (
        <instancedMesh ref={crowns} args={[undefined, undefined, plants.length]} {...bare}>
          <primitive object={CANOPY} attach="geometry" />
          {/* Only blossom is drawn on; green crowns keep plain shading. */}
          {lit && detail === 1 ? (
            <TreeLighting color={crown} />
          ) : (
            <Paint color={crown} map={blossom && detail !== 0 ? TEXTURE.blossom : undefined} />
          )}
        </instancedMesh>
      )}
      {accent && (
        <instancedMesh
          ref={dots}
          args={[undefined, undefined, plants.length * accent.count]}
          userData={bare.userData}
        >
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
          customDepthMaterial={part.depth}
          userData={{ inkMaterial: part.ink ?? unlined }}
          // The geometry belongs to the cached model file; unmounting must not free it.
          dispose={null}
          castShadow
          receiveShadow
        />
      ))}
    </>
  )
}

function Modelled(props: StandProps) {
  const { scene } = useGLTF(url(props.species))
  const parts = useMemo(() => exposedPlant(scene, FLORA[props.species]), [scene, props.species])
  if (litTree(props.plants[0])) {
    // Keep the source materials free of per-mesh curvature hooks.
    if (props.detail !== 'auto' && props.detail !== 2) return <Stand {...props} />
    return (
      <TreeModels plants={props.plants} parts={parts}>
        {(batch) => <Stand {...props} parts={batch} />}
      </TreeModels>
    )
  }
  return <Stand {...props} parts={parts} />
}

/** Every tree and shrub that has a species, at the chosen level of detail. */
export function GreenerySpecies({ plants, detail }: { plants: Plant[]; detail: Detail }) {
  const stands = useMemo(() => standsFor(plants), [plants])
  return stands.map(({ key, species, members }) => {
    const build = BUILT[species]
    if (build)
      return (
        <Stand key={species} species={species} plants={members} detail={detail} parts={build()} />
      )
    return (
      // While the file downloads, the simple shapes stand in.
      <Suspense key={key} fallback={<Stand species={species} plants={members} detail={detail} />}>
        <Modelled species={species} plants={members} detail={detail} />
      </Suspense>
    )
  })
}
