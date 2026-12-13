import type { Material } from 'three'

// The normal target is RGBA8. Reserve one value below the 0.1 ink threshold
// for foliage that neither emits nor receives the post-process glow.
export const NO_GLOW = '0.05'

/** Apply only to a private normal-pass material, before curvature is installed. */
export function withoutGlow(material: Material) {
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    // Both stock normal and cutout shaders end with main. Tag surviving
    // fragments after their normal, alpha test and coverage have been written.
    shader.fragmentShader = shader.fragmentShader.replace(
      /}\s*$/,
      `gl_FragColor.a = ${NO_GLOW};\n}\n`,
    )
  }
  material.customProgramCacheKey = () => key + '|no-glow'
  return material
}
