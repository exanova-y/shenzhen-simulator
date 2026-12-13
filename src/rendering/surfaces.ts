import { Color, DoubleSide, FrontSide, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import {
  float,
  materialColor,
  normalMap,
  normalWorld,
  positionWorld,
  texture,
  triplanarTexture,
  uv,
  vec4,
} from 'three/tsl'
import { arcade } from './photoreal/arcade.ts'
import { glazing } from './photoreal/glazing.ts'
import { mirror } from './photoreal/specular.ts'
import { SkinMaterial } from './photoreal/skin.ts'
import { grassy, lawn } from './photoreal/sward.ts'
import { TUNING } from './tuning.ts'
import { water } from './photoreal/water.ts'

/**
 * The scanned PBR sets in public/textures/pbr (see scripts/pbr.ts), plus
 * `water` and `glass`, which have no maps: their look is all reflection.
 */
export type Surface = Scanned | Clear
type Scanned =
  | 'pavers'
  | 'roadbed'
  | 'concrete'
  | 'tiles'
  // building walls: clean white render (Plaster002), tinted pale sandstone by Buildings.tsx
  | 'plaster'
  | 'facade'
  | 'metal'
  | 'fabric'
  | 'foliage'
  // planter beds: the soil set (Ground072) under the meadow, drawn by sward.ts
  | 'lawn'
  // polished black marble (Marble016): the rims of the planting beds
  | 'marble'
  // flaking rust on old iron (Rust009): the machinic garden's machine plants
  | 'rust'
type Clear = 'water' | 'glass'

/** Each clear surface is one material for the whole scene, whatever colour is asked for. */
const CLEAR: Record<Clear, () => MeshStandardNodeMaterial> = { water, glass: glazing }

/** Metres of real surface one texture tile shows, from each asset's capture (rendering.json surfaces.span). */
// lawn: the soil set's, from its source metadata
export const SPAN: Record<Scanned, number> = TUNING.surfaces.span

/** Gloss the maps do not carry: a scale on scanned roughness, and metalness where the set has none. */
// facade: The facade scan marks its glass metallic and smooth; the scale only takes the edge off.
// foliage, lawn: unused: sward.ts sets its own gloss
const FINISH: Record<Scanned, { rough: number; metal?: number }> = TUNING.surfaces.finish

const loader = new TextureLoader()
const sets = new Map<string, { color: Texture; normal: Texture; orm: Texture }>()

/** A scanned set's three maps, loaded once and shared (sward.ts reads the foliage set through it). */
export function load(name: string) {
  let set = sets.get(name)
  if (!set) {
    const fetch = (file: string, srgb: boolean) => {
      const t = loader.load(`${import.meta.env.BASE_URL}textures/pbr/${name}/${file}.jpg`)
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = TUNING.surfaces.anisotropy
      if (srgb) t.colorSpace = SRGBColorSpace
      return t
    }
    set = { color: fetch('color', true), normal: fetch('normal', false), orm: fetch('orm', false) }
    sets.set(name, set)
  }
  return set
}

export interface Coat {
  color: string
  /** a painted texture from the ink look, e.g. a pattern on clothes */
  map?: Texture
  normalMap?: Texture
  surface?: Surface
  /** metres per unit of the mesh's UVs; ground and walls use 1, ribbons their width */
  metresPerUV?: number
  doubleSided?: boolean
  /** living skin (skin.ts): light scatters under it */
  skin?: boolean
}

const coats = new Map<string, MeshStandardNodeMaterial>()

/**
 * One shared physically based material per distinct coat. Untextured coats
 * (people, props) keep their palette colour as albedo and stay matte, so the
 * characters read as themselves but take the same sun, sky and shadow as the
 * scanned street around them.
 */
export function coat(c: Coat): MeshStandardNodeMaterial {
  const scale = c.metresPerUV ?? 1
  const key = `${c.color}|${c.map?.uuid}|${c.normalMap?.uuid}|${c.surface}|${scale}|${c.doubleSided}|${c.skin}`
  let material = coats.get(key)
  if (material) return material
  if (c.surface === 'water' || c.surface === 'glass') {
    material = CLEAR[c.surface]()
    coats.set(key, material)
    return material
  }
  const finish = FINISH[c.surface ?? 'fabric']
  material = new (c.skin ? SkinMaterial : MeshStandardNodeMaterial)({
    color: new Color(c.color),
    map: c.map?.userData.inked ? null : (c.map ?? null),
    normalMap: c.normalMap ?? null,
    roughness: c.surface ? finish.rough : TUNING.surfaces.matte,
    metalness: finish.metal ?? 0,
    side: c.doubleSided ? DoubleSide : FrontSide,
  })
  // Plants: grass's surface mapped by world position, since box and ball UVs are not in metres.
  if (c.surface === 'foliage') grassy(material, vec4(materialColor, 1))
  else if (c.surface === 'lawn') lawn(material)
  else if (c.surface === 'marble') {
    // Mapped by world position from three sides: the rims are boxes of every length, and
    // box UVs would stretch one tile over each. No normal map: polished stone is flat.
    const set = load(c.surface)
    const sample = (map: Texture) =>
      triplanarTexture(texture(map), null, null, float(1 / SPAN.marble), positionWorld, normalWorld)
    material.colorNode = sample(set.color).rgb.mul(materialColor)
    material.userData.scan = { map: set.color, triplanar: SPAN.marble }
    const orm = sample(set.orm)
    material.aoNode = orm.r
    material.roughnessNode = orm.g
  } else if (c.surface) {
    const set = load(c.surface)
    const st = uv().mul(scale / SPAN[c.surface])
    // The scan is the albedo; the palette colour only tints it, so a vermilion
    // trim stays vermilion but gains the grain of real paint.
    material.colorNode = texture(set.color, st).rgb.mul(materialColor)
    // Node graphs do not export: the scene's glTF (scene/sceneGltf.ts) reads the scan here.
    material.userData.scan = { map: set.color, repeat: scale / SPAN[c.surface] }
    material.normalNode = normalMap(texture(set.normal, st))
    const orm = texture(set.orm, st)
    material.aoNode = orm.r
    material.roughnessNode = orm.g.mul(finish.rough)
    if (finish.metal === undefined) material.metalnessNode = orm.b
    // Curtain wall: its glass mirrors the arcade (arcade.ts) as brightly as a shop window
    // mirrors the sky.
    if (c.surface === 'facade') {
      material.envNode = arcade()
      mirror(material)
    }
  }
  // Named for the scene's glTF, so a surface can be found by name in Blender.
  if (c.surface) material.name = c.surface
  coats.set(key, material)
  return material
}
