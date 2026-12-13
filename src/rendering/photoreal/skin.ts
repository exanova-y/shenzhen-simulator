import { Color, Vector3 } from 'three'
import { MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import type { Node, NodeBuilder } from 'three/webgpu'
import { diffuseColor, materialColor, normalLocal, normalView, uniform, vec3 } from 'three/tsl'
import { tuning } from './specular.ts'
import { TUNING } from '../tuning.ts'

/**
 * Skin in v2 optics. Light enters skin, scatters under the surface and leaves
 * a little way off, so the edge between lit and unlit is soft and warm: red
 * travels furthest, blue hardly at all. A ball head lit as plain Lambert has
 * a hard grey terminator and reads as clay; this is the cheapest model that
 * does not: "wrap" lighting, with a wider wrap for red than for blue.
 *
 * It is not energy conserving (the wrap only adds light past where Lambert
 * stops), which is the point here: the cartoon heads want less modelling,
 * not more.
 */
export const SKIN = {
  /** how far past the terminator light reaches, per channel, as a cosine */
  reach: uniform(new Vector3(...TUNING.skin.reach)),
  /** a phone screen's light on its reader's face, as a multiple of the screen's colour */
  screen: uniform(TUNING.skin.screen),
}
tuning.skin = SKIN

/** Lambert's cosine, reaching round the terminator by SKIN.reach. 0 to 1 per channel. */
function wrapped(cosine: Node<'float'>): Node<'vec3'> {
  return vec3(cosine).add(SKIN.reach).div(SKIN.reach.add(1)).saturate()
}

class Subsurface extends PhysicalLightingModel {
  direct(input: Parameters<PhysicalLightingModel['direct']>[0], builder: NodeBuilder) {
    const lightDirection = input.lightDirection as Node<'vec3'>
    const lightColor = input.lightColor as Node<'vec3'>
    const reflected = input.reflectedLight as unknown as { directDiffuse: Node<'vec3'> }
    const facing = normalView.dot(lightDirection)
    // Only the difference from Lambert, which super.direct() adds as usual.
    // lightColor is already shadowed, so skin under a canopy does not glow.
    const scattered = wrapped(facing).sub(facing.saturate())
    reflected.directDiffuse.addAssign(
      diffuseColor.rgb
        .mul(scattered)
        .mul(lightColor)
        .mul(1 / Math.PI),
    )
    super.direct(input, builder)
  }
}

/** A matte standard material whose direct light scatters under the surface. */
export class SkinMaterial extends MeshStandardNodeMaterial {
  setupLightingModel() {
    return new Subsurface()
  }
}

export interface Screenlit {
  material: SkinMaterial
  /** the screen's colour right now, scene-linear; write to .value each frame */
  hue: { value: Vector3 }
}

/**
 * Skin for one head that a phone screen is shining on. The screen is a light
 * like any other, so it is tinted by the skin it lands on and scatters the
 * same way: it pools where the face turns to the phone and fades out warm.
 * (Painting the colour over the head instead, as the ink look does, turned
 * the whole face the screen's colour once the frame was tone mapped.)
 * `toward` is the direction to the phone in the head mesh's own frame.
 * One material per reader, since each phone keeps its own colour.
 */
export function screenlit(color: string, toward: Vector3): Screenlit {
  const hue = uniform(new Vector3())
  const material = new SkinMaterial({ color: new Color(color), roughness: TUNING.skin.roughness })
  const aim = toward.clone().normalize()
  const pool = wrapped(normalLocal.dot(vec3(aim.x, aim.y, aim.z)))
  // Squared: a phone is close, so its light falls off across the face faster than the sun's.
  material.emissiveNode = materialColor.mul(hue).mul(pool.mul(pool)).mul(SKIN.screen)
  return { material, hue }
}
