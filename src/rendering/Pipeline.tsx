import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { AgXToneMapping } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { chain } from './chain.ts'
import { GRADE } from './grade.ts'
import { REFLECTANCE } from './specular.ts'
import { RIPPLE } from './water.ts'
import { TUNING } from './tuning.ts'

type Passes = ReturnType<typeof chain>['passes']

/** Copies TUNING into the live passes and grade; a few dozen scalar writes a frame. */
function apply({ bounce, occlusion, reflection }: Passes) {
  occlusion.radius.value = TUNING.occlusion.radius
  occlusion.scale.value = TUNING.occlusion.strength
  bounce.radius.value = TUNING.bounce.radius
  bounce.giIntensity.value = TUNING.bounce.intensity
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
}

/**
 * Takes over drawing from react-three-fiber for the photoreal optics, as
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
