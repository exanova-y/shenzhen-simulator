import type { Camera, Scene } from 'three'
import { RenderPipeline, UnsignedByteType } from 'three/webgpu'
import type { WebGPURenderer } from 'three/webgpu'
import {
  unpackRGBToNormal,
  diffuseColor,
  packNormalToRGB,
  metalness,
  mrt,
  normalView,
  output,
  pass,
  roughness,
  sample,
  smoothstep,
  vec2,
  vec4,
  velocity,
} from 'three/tsl'
import { ssgi } from 'three/addons/tsl/display/SSGINode.js'
import { ssr } from 'three/addons/tsl/display/SSRNode.js'
import { traa } from 'three/addons/tsl/display/TRAANode.js'
import { grade, GRADE } from './grade.ts'
import { occlusion } from './occlusion.ts'

/**
 * The photoreal frame, as in three.js's webgpu_mrt example: one scene pass
 * writes a G-buffer (multiple render targets), and every screen-space effect
 * reads from it rather than drawing the scene again.
 *
 *   scene ─► MRT {colour, albedo, normal, metal/rough, velocity, depth}
 *        ─► GTAO: contact occlusion; SSGI: one bounce of indirect light
 *        ─► SSR:  reflections on water, glass and polished stone
 *        ─► grade (scene-linear) ─► TRAA ─► AgX tone map + sRGB
 *
 * SSGI's AO is what grounds the characters: it darkens the paving in the
 * hand's-width gap under each foot that the shadow map is too coarse to see.
 */
export function chain(renderer: WebGPURenderer, scene: Scene, camera: Camera) {
  const scenePass = pass(scene, camera)
  scenePass.setMRT(
    mrt({
      output,
      diffuseColor,
      normal: packNormalToRGB(normalView),
      metalrough: vec2(metalness, roughness),
      velocity,
    }),
  )
  // Albedo, normals and gloss survive in 8 bits; halving their bandwidth is
  // most of what keeps SSGI affordable at 60 fps.
  for (const name of ['diffuseColor', 'normal', 'metalrough']) {
    scenePass.getTexture(name).type = UnsignedByteType
  }
  const color = scenePass.getTextureNode('output')
  const albedo = scenePass.getTextureNode('diffuseColor')
  const depth = scenePass.getTextureNode('depth')
  const motion = scenePass.getTextureNode('velocity')
  const metalrough = scenePass.getTextureNode('metalrough')
  const packed = scenePass.getTextureNode('normal')
  const normal = sample((uv) => unpackRGBToNormal(packed.sample(uv)))

  const gi = ssgi(color, depth, normal, camera as never)
  // The "with temporal filtering, medium" preset; TRAA supplies the filtering.
  gi.sliceCount.value = 2
  gi.stepCount.value = 8
  gi.useTemporalFiltering = true
  gi.resolutionScale = 0.5
  // GTAO owns the occlusion (occlusion.ts); SSGI's would darken corners twice.
  gi.aoIntensity.value = 0
  const contactPass = occlusion(depth, normal, camera)
  const contact = contactPass.getTextureNode().r
  const lit = vec4(color.rgb.mul(contact).add(albedo.rgb.mul(gi.rgb)), color.a)

  // SSR traces only what it is told is metal. Telling it "metal or glossy" lets the
  // canal and the glass reflect while leaves and stone are skipped: rough
  // dielectrics only returned black misses (there is no equirect sky to fall back
  // on), which blended over foliage as black blots.
  const reflective = metalrough.r.max(smoothstep(0.3, 0.08, metalrough.g))
  const reflection = ssr(color, depth, normal, {
    metalnessNode: reflective,
    roughnessNode: metalrough.g,
    camera,
  })
  reflection.resolutionScale = 0.5
  // SSR returns radiance already weighted by metalness and Fresnel, with ray
  // length (not coverage) in alpha, so it adds; it does not blend.
  const reflected = vec4(lit.rgb.add(reflection.rgb), lit.a)

  const graded = vec4(grade(reflected.rgb), reflected.a)
  const pipeline = new RenderPipeline(renderer)
  pipeline.outputNode = traa(graded, depth, motion, camera as never)
  // Dev only: ?stage=<name> shows one stage of the chain instead of the frame;
  // __optics in the console holds the live passes and grade for tuning.
  if (import.meta.env.DEV) {
    const nan = (n: typeof color) =>
      vec4(n.r.notEqual(n.r).or(n.g.notEqual(n.g)).select(1, 0), n.r.lessThan(0).select(1, 0), 0, 1)
    const stages = {
      color,
      albedo,
      lit,
      reflected,
      graded,
      final: pipeline.outputNode,
      nan: nan(color),
      nanNormal: nan(packed),
      ao: vec4(contact, contact, contact, 1),
      gi: vec4(gi.rgb, 1),
    }
    const stage = new URLSearchParams(location.search).get('stage') as keyof typeof stages | null
    if (stage && stages[stage]) pipeline.outputNode = stages[stage]
    Object.assign(globalThis, {
      __optics: {
        gi,
        reflection,
        grade: GRADE,
        scene,
        camera,
        renderer,
      },
    })
  }
  // Radii, strengths and the grade come from TUNING each frame (Pipeline.tsx).
  return { pipeline, passes: { bounce: gi, occlusion: contactPass, reflection } }
}
