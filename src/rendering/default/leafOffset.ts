import { Matrix3, Matrix4, type Texture } from 'three'
import type { Plant } from '../../street/species.ts'

// GPU Gems 3 §4.3.1. The card covers about 1.4 m. Offset its shadow lookup
// up to 14 cm toward the eye, without moving the ink or the caster silhouette.
export const leafReceiver = /* glsl */ `
  #if defined(PHONG) && defined(USE_MAP)
    float coefficient = texture2D(leafOffsets, vMapUv).r;
    vec3 towardEye = transformDirectionByInverseViewMatrix(vViewPosition, viewMatrix);
    receiver += (worldToShadow * towardEye) * (0.14 * coefficient);
  #endif
`

export function leafOffset(plant: Plant, map: Texture) {
  // Invert tree placement for directions only. Shadow UVs span half the NDC
  // range. The orthographic projection makes this a linear displacement.
  const toTree = new Matrix4()
    .makeRotationZ(-plant.turn)
    .multiply(new Matrix4().makeRotationX(Math.PI / 2))
  const worldToShadow = new Matrix3()
  return {
    uniforms: { leafOffsets: { value: map }, worldToShadow: { value: worldToShadow } },
    update(view: Matrix4) {
      worldToShadow.setFromMatrix4(view.clone().multiply(toTree)).multiplyScalar(0.5 / plant.height)
    },
  }
}
