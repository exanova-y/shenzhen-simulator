import { EnvironmentNode, NodeMaterial } from 'three/webgpu'
import type { MeshStandardNodeMaterial, Node, NodeBuilder } from 'three/webgpu'
import {
  cameraWorldMatrix,
  isolate,
  materialEnvIntensity,
  normalView,
  positionViewDirection,
  pow4,
  roughness,
  uniform,
} from 'three/tsl'
import { TUNING } from '../tuning.ts'

/**
 * The scene's environment map is the sky as *fill light*, so Daylight turns it
 * down (scene.environmentIntensity < 1): shade is darker and bluer than the
 * dome looks. A mirror is different: a canal or a shop window shows the sky at
 * the brightness the sky itself has. This lighting node keeps the scene's
 * diffuse and specular sky as they are and tops the specular (radiance) alone
 * up to REFLECTANCE.sky, so reflections match the visible sky while shade and
 * ambient stay exactly as the lighting pass set them.
 *
 * Fresnel is not added here: the physical lighting model already weights the
 * radiance by the split-sum DFG term, F0 from the material's ior. That is what
 * makes water near-black underfoot and silver toward the far bank.
 */
export const REFLECTANCE = {
  /**
   * Radiance of the reflected sky, in units of the environment map. Ideally 1,
   * but Daylight bakes the map from a dimmer, bluer twin of the visible dome,
   * so 1 left water and glass a dull grey. 6 makes the reflected sky match the
   * dome by eye (measured 2026-12-04); revisit whenever the map changes, e.g.
   * when the HDRI replaces it.
   * Now rendering.json water.skyReflectance, which Pipeline also writes here each frame.
   */
  sky: uniform(TUNING.water.skyReflectance),
}

class Specular extends EnvironmentNode {
  setup(builder: NodeBuilder): undefined {
    super.setup(builder)
    const self = this as unknown as { _pmremNode: Node<'vec4'> | null; envNode: Node<'vec4'> }
    const probe = self._pmremNode ?? self.envNode
    const mirrored = positionViewDirection.negate().reflect(normalView)
    // As in EnvironmentNode: rough surfaces lean toward the normal so they do
    // not gather sky from behind their own tangent plane.
    const direction = pow4(roughness)
      .mix(mirrored, normalView)
      .normalize()
      .transformDirection(cameraWorldMatrix)
    const sky = probe.context({ getUV: () => direction, getTextureLevel: () => roughness })
    const lift = REFLECTANCE.sky.sub(materialEnvIntensity).max(0)
    const context = builder.context as unknown as { radiance: Node<'vec3'> }
    context.radiance.addAssign(isolate(sky.rgb.mul(lift)) as unknown as Node<'vec3'>)
    return undefined
  }
}

const base = NodeMaterial.prototype.setupEnvironment

// Dev: __reflection in the console holds every live uniform of agent 2's
// surfaces (sky reflectance, ripples, shop light, leaf transmission).
export const tuning: Record<string, unknown> = { reflectance: REFLECTANCE }
if (import.meta.env?.DEV) Object.assign(globalThis, { __reflection: tuning })

/** Makes a material's sky reflection full-strength (see Specular). Returns it for chaining. */
export function mirror<T extends MeshStandardNodeMaterial>(material: T): T {
  const target = material as unknown as {
    setupEnvironment: (builder: NodeBuilder) => Node | null
  }
  target.setupEnvironment = function (builder) {
    const env =
      (base.call(this, builder) as Node | null) ??
      (builder as unknown as { environmentNode: Node | null }).environmentNode
    return env ? new Specular(env) : null
  }
  return material
}
