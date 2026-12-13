import { Color } from 'three'

/** A group of named #rrggbb paints, as a shader takes them: one vec3 uniform per name. */
type Pigments = Record<string, string>

/** GLSL declarations for every paint in the groups. */
export const declared = (...groups: Pigments[]) =>
  groups
    .flatMap(Object.keys)
    .map((name) => `uniform vec3 ${name};`)
    .join('\n')

/** The uniforms themselves; three's Color converts the painted sRGB to linear. */
export const bound = (...groups: Pigments[]) =>
  Object.fromEntries(
    groups.flatMap(Object.entries).map(([name, hex]) => [name, { value: new Color(hex) }]),
  )
