import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { AgXToneMapping } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { BOUNCE_TINT, chain, LUT_SIZE, PALETTE_MIX } from './chain.ts'
import { table } from '../../chroma/lut.ts'
import { GRADE } from './grade.ts'
import { REFLECTANCE } from './specular.ts'
import { RIPPLE } from './water.ts'
import { TUNING } from '../tuning.ts'

type Passes = ReturnType<typeof chain>['passes']

/** Copies TUNING into the live passes and grade; a few dozen scalar writes a frame. */
let shaded = ''

function apply({ bounce, occlusion, contact, reflection, palette }: Passes) {
  occlusion.radius.value = TUNING.occlusion.radius
  occlusion.scale.value = TUNING.occlusion.strength
  contact.maxDistance.value = TUNING.contact.distance
  contact.thickness.value = TUNING.contact.thickness
  contact.shadowIntensity.value = TUNING.contact.intensity
  contact.quality.value = TUNING.contact.quality
  bounce.radius.value = TUNING.bounce.radius
  bounce.giIntensity.value = TUNING.bounce.intensity
  BOUNCE_TINT.value.set(TUNING.bounce.tint)
  reflection.intensity.value = TUNING.reflection.intensity
  reflection.maxDistance.value = TUNING.reflection.distance
  reflection.thickness.value = TUNING.reflection.thickness
  RIPPLE.strength.value = TUNING.water.ripple
  REFLECTANCE.sky.value = TUNING.water.skyReflectance
  const g = TUNING.grade
  GRADE.exposure.value = g.exposure
  GRADE.contrast.value = g.contrast
  GRADE.saturation.value = g.saturation
  GRADE.balance.value.set(1 + g.warmth, 1, 1 - g.warmth)
  GRADE.shade.value.set(1 - g.shadeCool, 1, 1 + g.shadeCool)
  const { mix, purple, pull } = TUNING.palette
  PALETTE_MIX.value = mix
  // The table is rebuilt only when its shading moves: 36 000 colours, a few milliseconds.
  const key = `${purple}|${pull}`
  if (key !== shaded) {
    shaded = key
    table(LUT_SIZE, { purple, pull }, palette.image.data as Uint8Array)
    palette.needsUpdate = true
  }
}

/**
 * Takes over drawing from react-three-fiber for the v2 optics, as
 * InkPass does for the ink look: a useFrame at priority 1 stops the default
 * render, and the render pipeline draws the frame instead.
 */
export function Pipeline() {
  const gl = useThree((s) => s.gl) as unknown as WebGPURenderer
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const { pipeline, passes } = useMemo(() => chain(gl, scene, camera), [gl, scene, camera])
  useEffect(() => {
    // AgX rather than ACES: it desaturates toward white in the highlights
    // instead of skewing hue, so sunlit vermilion stays vermilion.
    gl.toneMapping = AgXToneMapping
    return () => pipeline.dispose()
  }, [gl, pipeline])
  // Dev: ?nopost draws the scene straight to the screen, to tell a lighting
  // fault from a post-processing one.
  const direct = import.meta.env.DEV && location.search.includes('nopost')
  useFrame(() => {
    apply(passes)
    if (direct) gl.render(scene, camera)
    else pipeline.render()
  }, 1)
  return null
}
