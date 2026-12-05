import { Vector3 } from 'three'
import { float, luminance, mix, saturation, smoothstep, uniform } from 'three/tsl'
import type { Node } from 'three/webgpu'

/**
 * One colour grade over the whole frame, applied to scene-linear light before
 * tone mapping. Because characters and street pass through it together, they
 * share white point, contrast and saturation by construction: the grade is
 * where a composited look usually gives itself away, and here there is no
 * composite to give away.
 *
 * Uniforms, so the developer panel or a weather change can move them live.
 */
export const GRADE = {
  exposure: uniform(1.0),
  /** RGB gains for white balance: slightly warm sun on a cool, hazy fill */
  balance: uniform(new Vector3(1.03, 1.0, 0.96)),
  /** about mid-grey, in log2 stops; >1 steepens */
  contrast: uniform(1.08),
  saturation: uniform(0.92),
  /** tint multiplied into the shadows only: smoggy cyan, as in Shenzhen street photography */
  shade: uniform(new Vector3(0.94, 1.0, 1.04)),
}

const MID_GREY = 0.18

export function grade(linear: Node<'vec3'>) {
  const exposed = linear.mul(GRADE.exposure).mul(GRADE.balance)
  // Contrast pivots on mid-grey in log space, so it shapes the curve without
  // shifting exposure the way a linear scale about zero would.
  const contrasted = exposed.div(MID_GREY).max(1e-5).log2().mul(GRADE.contrast).exp2().mul(MID_GREY)
  const muted = saturation(contrasted, GRADE.saturation)
  const shadowed = smoothstep(float(MID_GREY), float(0), luminance(muted))
  return mix(muted, muted.mul(GRADE.shade), shadowed)
}
