import { useGLTF } from '@react-three/drei'
import type { Mesh } from 'three'
import { HAIRS } from '../street/crowdDemographics.ts'
import type { Hair as Style } from '../street/crowdDemographics.ts'
import { Afro, Dreadlocks } from './Coils.tsx'
import { Paint } from '../rendering/Paint.tsx'

const url = (style: string) => `${import.meta.env.BASE_URL}models/hair/${style}.glb`

/** A hairstyle from Quaternius's CC0 characters (see scripts/hair.ts). */
function Model({ style, color }: { style: (typeof HAIRS)[number]; color: string }) {
  const { nodes } = useGLTF(url(style))
  return (
    <mesh geometry={(nodes.hair as Mesh).geometry} castShadow>
      <Paint color={color} />
    </mesh>
  )
}

// Radians of the skull the crop covers from the crown, and how far it tips back.
const CROP_REACH = 1.5
const CROP_TILT = -0.75

/**
 * Short hair cut close: a cap over the top of the skull, tipped back so it
 * clears the forehead and comes lower at the nape. None of the models is this short.
 */
function Crop({ color }: { color: string }) {
  return (
    // A sphere's pole is +y; a quarter turn about x stands it on +z, then the tilt about y leans it back.
    <group rotation-y={CROP_TILT}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <sphereGeometry args={[1.03, 24, 12, 0, Math.PI * 2, 0, CROP_REACH]} />
        <Paint color={color} />
      </mesh>
    </group>
  )
}

/**
 * Hair, modelled around a unit sphere at the origin and facing +x, so the
 * caller places and scales it to the head it goes on.
 */
export function Hair({ style, color }: { style: Style; color: string }) {
  if (style === 'afro') return <Afro color={color} />
  if (style === 'dreadlocks') return <Dreadlocks color={color} />
  if (style === 'crop') return <Crop color={color} />
  return <Model style={style} color={color} />
}

for (const style of HAIRS) useGLTF.preload(url(style))
