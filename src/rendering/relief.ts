import { RepeatWrapping, TextureLoader } from 'three'
import type { Texture } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import {
  Fn,
  cameraPosition,
  float,
  modelWorldMatrix,
  normalMap,
  positionLocal,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { tuning } from './photoreal/specular.ts'
import { load } from './surfaces.ts'
import { TUNING } from './tuning.ts'

/**
 * Paving with depth, in v2 optics. The stones stay flat quads; the depth is
 * parallax occlusion mapping: each pixel's view ray is marched down through
 * the scan's height map until it meets the stone, and the scan is read there
 * instead of where the ray entered. Joints sink, faces stand proud and hide
 * the joints behind them at a low angle, which a normal map alone cannot do.
 * Chosen over real displacement because the paving is 60 000 quads already;
 * displacement would need each of them tessellated.
 *
 * The scan is laid in the mall's own frame, continuous from stone to stone,
 * because these sets carry their own bond: the quads under it are only what
 * cuts the paving to its outline.
 */
export const RELIEF = {
  /** scales every set's depth; 0 is a flat scan */
  depth: uniform(TUNING.relief.depth),
}
tuning.relief = RELIEF

export type Embossed = 'slabs' | 'flags'

/**
 * Metres one repeat covers, metres from the highest to the lowest point, and a lift on albedo:
 * rendering.json relief.slabs and relief.flags.
 */
// slabs: Eight courses to a repeat: 3.2 m puts one on each 0.4 m file of pale slabs. Dark as
// scanned (Tiles084); lifted like the flags so the two still read as pale and dark.
// flags: Six tiles to a repeat: 4.8 m puts one on each 0.8 m stone (street/pavement.ts).
// The scan is near black; lifted to the mid grey the dark bands had.

/** The mall's frame in the paving mesh's coordinates: a point on the axis, and radians from x to it. */
export interface Frame {
  origin: [number, number]
  angle: number
}

// Layers the ray is tested at (relief.steps). The step between two is refined linearly, so
// ten is enough for joints a few centimetres deep.
// relief.graze: below this the ray is so flat it would cross many stones; depth is capped as if seen from here.

const loader = new TextureLoader()

/** Where a ray entering at `st` and travelling `reach` (in UV, over the full depth) meets the stone. */
function march(height: Texture, st: Node<'vec2'>, reach: Node<'vec2'>): Node<'vec2'> {
  const STEPS = TUNING.relief.steps
  return Fn(() => {
    // All in units of the full depth: 0 at the highest face, 1 at the bottom of a joint.
    const hit = float(1).toVar()
    const above = float(1).toVar()
    const gap = float(1).sub(texture(height, st).r).toVar()
    for (let i = 1; i <= STEPS; i++) {
      const down = i / STEPS
      const now = float(1)
        .sub(texture(height, st.add(reach.mul(down))).r)
        .sub(down)
      const under = now.lessThanEqual(0)
      // The crossing, between the last layer above the stone and this one below it.
      const crossing = float(down).sub(
        gap
          .div(gap.sub(now).max(1e-4))
          .oneMinus()
          .mul(1 / STEPS),
      )
      // select, not If: sampling inside a branch has no screen-space derivatives.
      hit.assign(under.and(above.greaterThan(0.5)).select(crossing, hit))
      above.assign(under.select(0, above))
      gap.assign(now)
    }
    return st.add(reach.mul(hit))
  })() as unknown as Node<'vec2'>
}

const made = new Map<string, MeshStandardNodeMaterial>()

/** The material for paving of one kind, laid in `frame`. Shared by every stone of that kind. */
export function relief(kind: Embossed, frame: Frame): MeshStandardNodeMaterial {
  const key = `${kind}|${frame.origin}|${frame.angle}`
  let material = made.get(key)
  if (material) return material
  const { span, depth, gain } = TUNING.relief[kind]
  const set = load(kind)
  const height = loader.load(`${import.meta.env.BASE_URL}textures/pbr/${kind}/height.jpg`)
  height.wrapS = height.wrapT = RepeatWrapping
  const along = vec3(Math.cos(frame.angle), Math.sin(frame.angle), 0)
  const across = vec3(-Math.sin(frame.angle), Math.cos(frame.angle), 0)
  // positionLocal is the point on the placed stone, in the paving mesh's frame.
  const p = positionLocal.sub(vec3(frame.origin[0], frame.origin[1], 0))
  const st = vec2(p.dot(along), p.dot(across)).div(span)
  // The view ray in the surface's own frame: x along the mall, y across, z out of the ground.
  const eye = cameraPosition.sub(positionWorld)
  const world = (axis: Node<'vec3'>) => eye.dot(axis.transformDirection(modelWorldMatrix))
  const view = vec3(world(along), world(across), world(vec3(0, 0, 1))).normalize()
  // Far stones are too small for depth to show; fading it out also stops it shimmering.
  const [full, none] = TUNING.relief.fade
  const near = smoothstep(float(none), float(full), eye.length())
  const reach = view.xy
    .div(view.z.max(TUNING.relief.graze))
    .mul(-depth / span)
    .mul(RELIEF.depth)
    .mul(near)
  const at = march(height, st, reach)
  material = new MeshStandardNodeMaterial()
  material.colorNode = texture(set.color, at).rgb.mul(gain)
  material.normalNode = normalMap(texture(set.normal, at))
  const orm = texture(set.orm, at)
  material.aoNode = orm.r
  material.roughnessNode = orm.g
  material.metalnessNode = float(0)
  // Node graphs do not export: the scene's glTF (scene/sceneGltf.ts) reads the lay here.
  material.name = kind
  material.userData.scan = { map: set.color, planar: { ...frame, span }, gain }
  made.set(key, material)
  return material
}
