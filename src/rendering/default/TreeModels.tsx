import { useFrame, useLoader } from '@react-three/fiber'
import { useEffect, useMemo, type ReactNode } from 'react'
import {
  MirroredRepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type MeshToonMaterial,
  type Texture,
} from 'three'
import { CURVATURE, torus } from '../../physics/index.ts'
import { FLORA } from '../../scene/flora.ts'
import { unlinedMaterial, type Part } from '../../scene/models.ts'
import type { Plant } from '../../street/species.ts'
import { withoutGlow } from '../ink/foliageGlow.ts'
import { barkMesh } from './barkMesh.ts'
import { camphorBark } from './camphorBark.ts'
import { camphorLeaves } from './camphorLeaves.ts'
import { camphorShadow } from './camphorShadow.ts'
import { setTreeSlots, type TreePart } from './treeBatches.ts'

interface Props {
  plants: Plant[]
  parts: Part[]
  children: (parts: TreePart[]) => ReactNode
}

function palmBranch(part: Part) {
  return {
    ...part,
    material: new MeshStandardMaterial({ color: (part.material as MeshToonMaterial).color }),
    ink: unlinedMaterial(),
    depth: new MeshDepthMaterial({ depthPacking: RGBADepthPacking }),
  }
}

// One shared set of materials and two levels of trunk tessellation per species.
// Keep the GLB geometry pristine: its ordinary comparison twin shares the loader cache.
function treeParts(plants: Plant[], parts: Part[], textures: Texture[]) {
  const species = plants[0].species
  const bark = FLORA[species].bark!
  const scale = plants.reduce((sum, p) => sum + p.height, 0) / plants.length
  const maps = textures.map((t) => t.clone())
  const [color, normal, height, offsets] = maps
  if (offsets) offsets.flipY = false
  color.colorSpace = SRGBColorSpace
  for (const map of [color, normal, height]) {
    map.wrapS = map.wrapT = MirroredRepeatWrapping
    map.anisotropy = 4
    map.needsUpdate = true
  }
  const coarse: TreePart[] = []
  const detailed = parts.map((part) => {
    const leaf = part.material.alphaTest > 0 || part.sourceName === 'phoenix leaf'
    if (
      leaf ||
      (species === 'palm' && !['phoenix trunk', 'phoenix stem'].includes(part.sourceName!))
    ) {
      const result = leaf ? camphorLeaves(part) : palmBranch(part)
      return { ...result, geometry: part.geometry.clone() }
    }
    const trunk = camphorBark(part, scale, { color, normal, height }, bark)
    coarse.push({ ...trunk, barkRange: 'far', geometry: barkMesh(part, scale, false) })
    return { ...trunk, barkRange: 'near' as const }
  })
  // Palm geometry has no UV cutouts. Its shader omits the offset sampler.
  const shadow = camphorShadow(detailed, plants, offsets ?? height)
  const models = [...detailed, ...coarse]
  for (const part of models) setTreeSlots(part, plants.length)
  for (const part of detailed) withoutGlow(part.ink!)
  return {
    models,
    shadow,
    dispose() {
      shadow.dispose()
      maps.forEach((map) => map.dispose())
      models.forEach((part) => part.geometry.dispose())
      for (const part of detailed) {
        part.material.dispose()
        part.ink?.dispose()
        part.depth.dispose()
      }
    },
  }
}

export function TreeModels({ plants, parts, children }: Props) {
  const { species } = plants[0]
  const root = import.meta.env.BASE_URL + 'textures/'
  const urls = ['color', 'normal', 'height'].map(
    (name) => root + 'pbr/' + FLORA[species].bark + '/' + name + '.jpg',
  )
  if (species !== 'palm')
    urls.push(root + (species === 'banyan' ? 'banyan' : 'camphor') + 'Offsets.png')
  const textures = useLoader(TextureLoader, urls)
  const tree = useMemo(() => treeParts(plants, parts, textures), [plants, parts, textures])
  useEffect(() => () => tree.dispose(), [tree])
  useFrame(({ gl }) => tree.shadow.update(gl, !!torus.cell && CURVATURE.along === 0))
  return children(tree.models)
}
