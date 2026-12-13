import { MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import type { Node, NodeBuilder } from 'three/webgpu'
import { diffuseColor, normalView, positionViewDirection, uniform } from 'three/tsl'
import { Vector3 } from 'three'
import { TUNING } from '../tuning.ts'
import { tuning } from './specular.ts'

/**
 * Light through a leaf. A leaf is a thin slab that transmits about as much
 * as it reflects, and what comes through is yellower and more saturated
 * than what bounces off (chlorophyll absorbs red and blue twice: in and out).
 * Two terms, per direct light, added to the diffuse:
 *
 * - diffuse transmission: sun on the far face lights the near one, ∝ N·(−L).
 *   This is what makes the shaded side of a crown glow instead of going grey.
 * - a forward-scattering lobe (Barré-Brisebois 2011, as in MeshSSSNodeMaterial):
 *   looking toward the sun through the canopy, leaves blaze.
 *
 * Both use the light's colour after shadowing, so a leaf deep in the crown,
 * shadowed by the leaves in front, does not glow.
 */
export const TRANSMISSION = {
  /** fraction of the light on the far face that comes through */
  amount: uniform(TUNING.leaf.amount),
  /** multiplies the leaf's albedo: transmitted light is yellower (rendering.json leaf.light) */
  tint: uniform(new Vector3(...TUNING.leaf.light)),
  /** how tightly the glow follows the sun's direction */
  power: uniform(TUNING.leaf.power),
  /** strength of that glow relative to the diffuse transmission */
  forward: uniform(TUNING.leaf.forward),
  /** bends the scattering direction by the normal: a leaf is not a pane */
  distortion: uniform(TUNING.leaf.distortion),
}
tuning.transmission = TRANSMISSION

class Translucent extends PhysicalLightingModel {
  direct(input: Parameters<PhysicalLightingModel['direct']>[0], builder: NodeBuilder) {
    const lightDirection = input.lightDirection as Node<'vec3'>
    const lightColor = input.lightColor as Node<'vec3'>
    const reflected = input.reflectedLight as unknown as { directDiffuse: Node<'vec3'> }
    const t = TRANSMISSION
    // Lambert on the far face; normalView is already flipped for back faces.
    const through = normalView.negate().dot(lightDirection).saturate()
    const half = lightDirection.add(normalView.mul(t.distortion)).normalize()
    const glow = positionViewDirection.dot(half.negate()).saturate().pow(t.power).mul(t.forward)
    const colour = diffuseColor.rgb.mul(t.tint).mul(t.amount)
    // 1/π: the same Lambert normalisation the reflected diffuse uses.
    const transmitted = colour
      .mul(through.add(glow))
      .mul(lightColor)
      .mul(1 / Math.PI)
    reflected.directDiffuse.addAssign(transmitted)
    super.direct(input, builder)
  }
}

/** A standard material whose direct light also passes through it, for leaf cards. */
export class LeafMaterial extends MeshStandardNodeMaterial {
  setupLightingModel() {
    return new Translucent()
  }
}
