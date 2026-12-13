import { BufferGeometry, Color, MathUtils, Uint8BufferAttribute, Vector3 } from 'three'
import type { Object3D } from 'three'
import { V2 } from '../rendering/regime.ts'
import type { Flora } from './flora.ts'
import { prepare } from './models.ts'

/**
 * The unit plant frame lets us approximate how much sky a leaf can see. Deep inside the
 * crown and down at the roots it sees less. Bake once per prop, sharing the glTF buffers
 * without changing the original, since the same grass may also be used outside a bed.
 */
export function exposedPlant(source: Object3D, flora: Flora) {
  const parts = prepare(source, flora)
  const p = new Vector3()
  for (const part of parts) {
    const { material, geometry, matrix } = part
    if (!material.alphaTest) continue
    const shaded = new BufferGeometry()
    shaded.setIndex(geometry.index)
    for (const [name, attribute] of Object.entries(geometry.attributes))
      shaded.setAttribute(name, attribute)

    const positions = geometry.getAttribute('position')
    const colors = new Uint8BufferAttribute(positions.count * 3, 3, true)
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(matrix)
      const vertical = MathUtils.smoothstep(p.z, flora.trunk, 1)
      const rim = flora.spread ? MathUtils.smoothstep(Math.hypot(p.x, p.y), 0, flora.spread) : 0
      const light = 1 - 0.56 * (1 - vertical) * (1 - 0.75 * rim)
      colors.setXYZ(i, light, light, light)
    }
    shaded.setAttribute('color', colors)
    part.geometry = shaded
    material.vertexColors = true
  }

  // v2's foliage shader already shifts the greens. In ink, preserve the scanned
  // luminance and leave non-green texels alone so flower atlases keep their blooms.
  if (!V2 && flora.leaf) {
    const tint = new Color(flora.leaf)
    tint.multiplyScalar(1 / (0.2126 * tint.r + 0.7152 * tint.g + 0.0722 * tint.b))
    for (const material of new Set(parts.map((part) => part.material))) {
      if (!material.alphaTest) continue
      const before = material.onBeforeCompile.bind(material)
      const key = material.customProgramCacheKey()
      material.onBeforeCompile = (shader, renderer) => {
        before(shader, renderer)
        shader.uniforms.leafTint = { value: tint }
        shader.fragmentShader =
          'uniform vec3 leafTint;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
          float greenMask = smoothstep(0.0, 0.045, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
          float leafLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(diffuseColor.rgb, leafTint * leafLuma, greenMask * 0.72);`,
          )
      }
      material.customProgramCacheKey = () => key + '|leafTint'
    }
  }
  return parts
}
