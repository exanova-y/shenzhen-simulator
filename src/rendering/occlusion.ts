import type { Camera } from 'three'
import type { Node } from 'three/webgpu'
import { ao } from 'three/addons/tsl/display/GTAONode.js'

/**
 * Ambient occlusion for contact: the dark seam where a foot, a kerb or a
 * planter meets the paving, and the tucked-in corners that see little sky.
 *
 * Ground-truth AO (GTAO) rather than SSGI's own visibility term. SSGI's is
 * tuned to shade broad bounce light and read at most a few percent darker in
 * a contact gap, which left walkers looking pasted onto the street. SSGI
 * keeps the bounce; this pass owns the occlusion, so nothing is darkened twice.
 * Radius and strength come from TUNING.occlusion each frame.
 */
export function occlusion(depth: Node, normal: Node, camera: Camera) {
  const pass = ao(depth, normal, camera)
  pass.samples.value = 12
  pass.thickness.value = 1
  // Half resolution with temporal filtering: TRAA downstream resolves the noise.
  pass.resolutionScale = 0.5
  pass.useTemporalFiltering = true
  return pass
}
