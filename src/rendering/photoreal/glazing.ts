import { Color, Vector3 } from 'three'
import { MeshPhysicalNodeMaterial } from 'three/webgpu'
import { float, normalView, positionViewDirection, uniform, vec3 } from 'three/tsl'
import { CHROMA } from '../../chroma/gamut.ts'
import { mirror, tuning } from './specular.ts'
import { TUNING } from '../tuning.ts'

/**
 * Shop-window glass for the v2 optics. A pane is two things seen at
 * once: the sky and street it reflects, and the lit shop behind it. Fresnel
 * splits them: face-on, 4 % reflects and the interior shows; at a slant down
 * the street the interior fades and the pane turns to sky. The reflection is
 * the environment at full strength (specular.ts) plus SSR of the street; the
 * interior is an emissive glow weighted by what the glass transmits.
 */

// Float glass. F0 = ((n−1)/(n+1))² ≈ 0.04. (rendering.json glazing.ior)
const IOR = TUNING.glazing.ior
// The pane's own colour: what little it scatters. Dark, so it does not read as paint. (chroma/environs.ts glazing.pane)
const PANE = CHROMA.glazing.pane
// chroma/environs.ts glazing.shoplight is sRGB; Color decodes it to the scene-linear value the uniform holds.
const interior = new Color(CHROMA.glazing.shoplight)

export const SHOPLIGHT = {
  /** fluorescent-lit interiors: a cool white, dimmer than daylight outside */
  color: uniform(new Vector3(interior.r, interior.g, interior.b)),
  intensity: uniform(TUNING.glazing.shoplight),
}
tuning.shoplight = SHOPLIGHT

export function glazing(): MeshPhysicalNodeMaterial {
  const material = mirror(
    new MeshPhysicalNodeMaterial({
      color: new Color(PANE),
      roughness: TUNING.glazing.roughness,
      metalness: 0,
      ior: IOR,
    }),
  )
  // Schlick transmittance, 1 − F: the share of the interior's light that gets out.
  const cosine = normalView.dot(positionViewDirection).saturate()
  const f0 = ((IOR - 1) / (IOR + 1)) ** 2
  const fresnel = float(1)
    .sub(cosine)
    .pow(5)
    .mul(1 - f0)
    .add(f0)
  material.emissiveNode = vec3(SHOPLIGHT.color).mul(SHOPLIGHT.intensity).mul(float(1).sub(fresnel))
  return material
}
