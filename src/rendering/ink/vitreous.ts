import { DoubleSide, FrontSide, MeshToonMaterial } from 'three'
import type { Texture } from 'three'
import { tones } from '../southPark.ts'
import { TUNING } from '../tuning.ts'

/**
 * Glass for the ink look: the cel paint, seen through. A pane is clearest
 * where it faces the viewer and closes up toward its silhouette (Fresnel), so
 * a tower reads as a tinted volume with firm edges rather than a missing wall.
 * Where the pane carries the hand-inked glass tile, the tile's dark mullion
 * lines stay near-opaque: the frame is what tells glass from air.
 *
 * It blends but still writes depth. The ink pass (scene/InkPass.tsx) traces
 * outlines from the paint target's depth, so a pane that wrote none would lose
 * its outline against whatever shows through it.
 */

const glsl = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`)

// Read when the material compiles (rendering.json vitreous): edits take effect on reload.
const { faceOn, grazing, power, frame, frameDark, frameLight } = TUNING.vitreous

// Inserted where the toon shader has its final `normal` and, under USE_MAP,
// the tile's own texel (`sampledDiffuseColor`, before the tint multiplied it).
const SEE_THROUGH = /* glsl */ `
  float vitreousFacing = abs(dot(normalize(normal), normalize(vViewPosition)));
  float vitreousAlpha = mix(${glsl(faceOn)}, ${glsl(grazing)}, pow(1.0 - vitreousFacing, ${glsl(power)}));
  #ifdef USE_MAP
    float vitreousTile = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    float vitreousFrame = 1.0 - smoothstep(${glsl(frameDark)}, ${glsl(frameLight)}, vitreousTile);
    vitreousAlpha = mix(vitreousAlpha, max(vitreousAlpha, ${glsl(frame)}), vitreousFrame);
  #endif
  diffuseColor.a = vitreousAlpha;
`

const panes = new Map<string, MeshToonMaterial>()

/** The glass of one tint (and tile); one material per distinct pane, as Paint.tsx shares paints. */
export function vitreous(color: string, map?: Texture, doubleSided = false): MeshToonMaterial {
  const key = `${color}|${map?.uuid}|${doubleSided}`
  let pane = panes.get(key)
  if (!pane) {
    pane = new MeshToonMaterial({
      color,
      map: map ?? null,
      gradientMap: tones,
      transparent: true,
      depthWrite: true,
      side: doubleSided ? DoubleSide : FrontSide,
    })
    // Set at construction: scene/curvature.ts wraps both of these later to bend the world.
    pane.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `${SEE_THROUGH}\n#include <opaque_fragment>`,
      )
    }
    pane.customProgramCacheKey = () => 'vitreous'
    panes.set(key, pane)
  }
  return pane
}
