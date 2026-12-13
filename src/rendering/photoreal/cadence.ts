import type { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js'

/**
 * Renders one shadow cascade per frame instead of all of them.
 *
 * Every cascade draws the whole street again from the sun, about 10 ms each
 * on an M-series GPU with ~600 casters, so four cascades alone overran the
 * 16.7 ms frame threefold. Even frames redraw the nearest cascade, which holds
 * the walkers and their moving feet; odd frames take the far cascades in turn,
 * where only towers stand and nothing moves.
 *
 * A skipped cascade keeps the light matrix it was rendered with (three updates
 * the matrix only when it redraws the map), so its shadows are a few frames
 * old rather than misplaced: at walking pace, centimetres in a cascade whose
 * texels are tens of centimetres wide.
 */
export function stagger(csm: CSMShadowNode, frame: number) {
  // Cascades exist once the node has been built for the first frame.
  const cascades = csm.lights
  if (cascades.length === 0) return
  const far = cascades.length - 1
  const due = frame % 2 === 0 || far === 0 ? 0 : 1 + (((frame - 1) / 2) % far)
  cascades.forEach(({ shadow }, i) => {
    if (!shadow) return
    shadow.autoUpdate = false
    if (i === due) shadow.needsUpdate = true
  })
}
