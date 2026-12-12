import { AgXToneMapping, Color, Data3DTexture, LinearFilter, SRGBColorSpace } from 'three'
import type { Camera, Scene } from 'three'
import { RenderPipeline, UnsignedByteType } from 'three/webgpu'
import type { Node, WebGPURenderer } from 'three/webgpu'
import {
  unpackRGBToNormal,
  diffuseColor,
  float,
  sRGBTransferOETF,
  packNormalToRGB,
  metalness,
  mrt,
  normalView,
  output,
  pass,
  renderOutput,
  roughness,
  sample,
  smoothstep,
  texture3D,
  uniform,
  vec2,
  vec4,
  velocity,
} from 'three/tsl'
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js'
import { ssgi } from 'three/addons/tsl/display/SSGINode.js'
import { ssr } from 'three/addons/tsl/display/SSRNode.js'
import { sss } from 'three/addons/tsl/display/SSSNode.js'
import { traa } from 'three/addons/tsl/display/TRAANode.js'
import { lut3D } from 'three/addons/tsl/display/Lut3DNode.js'
import { grade, GRADE } from './grade.ts'
import { occlusion } from './occlusion.ts'
import { SUN } from './sunlight.ts'
import { TUNING } from './tuning.ts'
import { table } from '../chroma/lut.ts'

/** Grid points a side: 33 is the .cube default, fine enough that no edge shows between them. */
export const LUT_SIZE = TUNING.palette.lutSize
/** 0 shows the frame as rendered, 1 fully painted in the palette (chroma/lut.ts). */
export const PALETTE_MIX = uniform(1)
/** Multiplies the SSGI bounce; set from TUNING.bounce.tint each frame (Pipeline.tsx). */
export const BOUNCE_TINT = uniform(new Color(1, 1, 1))

/**
 * The v2 frame, as in three.js's webgpu_mrt example: one scene pass
 * writes a G-buffer (multiple render targets), and every screen-space effect
 * reads from it rather than drawing the scene again.
 *
 *   scene ─► MRT {colour, albedo, normal, metal/rough, velocity, depth}
 *        ─► GTAO: occlusion; SSS: contact shadows; SSGI: one bounce of indirect light
 *        ─► SSR:  reflections on water, glass and polished stone
 *        ─► grade (scene-linear) ─► AgX tone map + sRGB ─► palette LUT ─► sky ─► TRAA
 *
 * GTAO (occlusion.ts) darkens only the indirect light (the bounce) in the gaps the
 * shadow map is too coarse to see; contact shadows (SSS) ground the feet in sunlight.
 * SSGI's own AO is zeroed, and its bounce is disconnected below for now.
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

  // Which passes run, and their sample counts, are fixed when the chain is built: an edit
  // to rendering.json reloads the page. Radii and strengths follow TUNING each frame.
  const { occlusion: ao, contact: touch, bounce } = TUNING
  const gi = ssgi(color, depth, normal, camera as never)
  // Medium preset by default (2 slices × 8 steps, half size); TRAA does the temporal filtering.
  gi.sliceCount.value = bounce.slices
  gi.stepCount.value = bounce.steps
  gi.useTemporalFiltering = true
  gi.resolutionScale = bounce.resolution
  // GTAO owns the occlusion (occlusion.ts); SSGI's would darken corners twice.
  gi.aoIntensity.value = 0
  // TRAA only averages the jittered samples over time; this smooths within the frame,
  // edge-aware on depth and normals so the bounce does not bleed across silhouettes.
  // The addon's typings declare it a bare Node; at runtime it is a vec4 texture like gi.
  const smoothed = denoise(gi, depth, normal, camera) as unknown as Node<'vec4'>
  const occlusionPass = occlusion(depth, normal, camera)
  const occluded = ao.on ? occlusionPass.getTextureNode().r : float(1)
  // Contact shadows: rays marched from each pixel toward the sun through the depth buffer.
  const contactPass = sss(depth, camera, SUN)
  contactPass.useTemporalFiltering = true
  const contact = touch.on ? contactPass.getTextureNode().r : float(1)
  // L = L_sun·S_map·S_contact + (L_ambient + L_bounce)·A. The scene pass already holds
  // L_sun·S_map; L_ambient is 0 while the HDRI fill is off (Daylight.tsx). AO stands for
  // sky and bounce that cannot reach a crevice, so it never darkens the sun.
  const direct = color.rgb.mul(contact)
  const indirect = albedo.rgb.mul(smoothed.rgb).mul(BOUNCE_TINT).mul(occluded)
  // A pass left out of the graph is not run, so "on: false" also saves its cost.
  const lit = vec4(bounce.on ? direct.add(indirect) : direct, color.a)

  // SSR traces only what it is told is metal. Telling it "metal or glossy" lets the
  // canal and the glass reflect while leaves and stone are skipped: rough
  // dielectrics only returned black misses (there is no equirect sky to fall back
  // on), which blended over foliage as black blots.
  const reflective = metalrough.r.max(
    smoothstep(TUNING.reflection.roughCut, TUNING.reflection.mirrorCut, metalrough.g),
  )
  const reflection = ssr(color, depth, normal, {
    metalnessNode: reflective,
    roughnessNode: metalrough.g,
    camera,
  })
  reflection.resolutionScale = TUNING.reflection.resolution
  // SSR returns radiance already weighted by metalness and Fresnel, with ray
  // length (not coverage) in alpha, so it adds; it does not blend.
  // Off for now with the bounce. Restore with
  // const reflected = vec4(lit.rgb.add(reflection.rgb), lit.a)
  const reflected = lit

  const graded = vec4(grade(reflected.rgb), reflected.a)
  const pipeline = new RenderPipeline(renderer)
  // The palette works on display colour, which its paints are given in: so the tone map
  // and sRGB encoding are done here, not by the pipeline, and the table comes after.
  pipeline.outputColorTransform = false
  const display = (n: Node<'vec4'>) => renderOutput(n, AgXToneMapping, SRGBColorSpace)
  const palette = new Data3DTexture(table(LUT_SIZE), LUT_SIZE, LUT_SIZE, LUT_SIZE)
  palette.minFilter = palette.magFilter = LinearFilter
  palette.needsUpdate = true
  const painted = lut3D(display(graded), texture3D(palette), LUT_SIZE, PALETTE_MIX)
  // Where nothing stands in front of the dome (firmament.ts writes no depth), its painted
  // gradient is shown as painted: grade, AgX and palette turned it white, then mauve-grey.
  const open = depth.r.greaterThanEqual(1)
  const composed = open.select(vec4(sRGBTransferOETF(color.rgb), 1), painted)
  // TRAA comes last, on display colour, so it sees the sky as it is shown. Swapped in after
  // TRAA, the sky mask followed each frame's jitter unsmoothed while the edges kept graded
  // sky in their history: distant leaves flickered between the two skies.
  const anti = traa(composed, depth, motion, camera as never)
  pipeline.outputNode = anti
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
      ao: vec4(occluded, occluded, occluded, 1),
      contact: vec4(contact, contact, contact, 1),
      gi: vec4(smoothed.rgb, 1),
      giRaw: vec4(gi.rgb, 1),
    }
    const stage = new URLSearchParams(location.search).get('stage') as keyof typeof stages | null
    if (stage && stages[stage]) pipeline.outputNode = display(stages[stage] as Node<'vec4'>)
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
  return {
    pipeline,
    passes: { bounce: gi, occlusion: occlusionPass, contact: contactPass, reflection, palette },
  }
}
