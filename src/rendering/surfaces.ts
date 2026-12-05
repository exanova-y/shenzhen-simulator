import { Color, DoubleSide, FrontSide, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import { materialColor, normalMap, texture, uv } from 'three/tsl'
import { glazing } from './glazing.ts'
import { mirror } from './specular.ts'
import { water } from './water.ts'

/**
 * The scanned PBR sets in public/textures/pbr (see scripts/pbr.ts), plus
 * `water` and `glass`, which have no maps: their look is all reflection.
 */
export type Surface = Scanned | Clear
type Scanned = 'pavers' | 'asphalt' | 'concrete' | 'tiles' | 'facade' | 'metal' | 'fabric'
type Clear = 'water' | 'glass'

/** Each clear surface is one material for the whole scene, whatever colour is asked for. */
const CLEAR: Record<Clear, () => MeshStandardNodeMaterial> = { water, glass: glazing }

/** Metres of real surface one texture tile shows, from each asset's capture. */
const SPAN: Record<Scanned, number> = {
  pavers: 1.8,
  asphalt: 2.5,
  concrete: 1.4,
  tiles: 0.6,
  facade: 26,
  metal: 1,
  fabric: 0.15,
}

/** Gloss the maps do not carry: a scale on scanned roughness, and metalness where the set has none. */
const FINISH: Record<Scanned, { rough: number; metal?: number }> = {
  pavers: { rough: 1 },
  asphalt: { rough: 1 },
  concrete: { rough: 1 },
  tiles: { rough: 0.7 },
  // The facade scan marks its glass metallic and smooth; the scale only takes the edge off.
  facade: { rough: 0.6 },
  metal: { rough: 0.8, metal: 0.9 },
  fabric: { rough: 1 },
}

const loader = new TextureLoader()
const sets = new Map<string, { color: Texture; normal: Texture; orm: Texture }>()

function load(name: string) {
  let set = sets.get(name)
  if (!set) {
    const fetch = (file: string, srgb: boolean) => {
      const t = loader.load(`${import.meta.env.BASE_URL}textures/pbr/${name}/${file}.jpg`)
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = 8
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
  const key = `${c.color}|${c.map?.uuid}|${c.normalMap?.uuid}|${c.surface}|${scale}|${c.doubleSided}`
  let material = coats.get(key)
  if (material) return material
  if (c.surface === 'water' || c.surface === 'glass') {
    material = CLEAR[c.surface]()
    coats.set(key, material)
    return material
  }
  const finish = FINISH[c.surface ?? 'fabric']
  material = new MeshStandardNodeMaterial({
    color: new Color(c.color),
    map: c.map?.userData.inked ? null : (c.map ?? null),
    normalMap: c.normalMap ?? null,
    roughness: c.surface ? finish.rough : 0.78,
    metalness: finish.metal ?? 0,
    side: c.doubleSided ? DoubleSide : FrontSide,
  })
  if (c.surface) {
    const set = load(c.surface)
    const st = uv().mul(scale / SPAN[c.surface])
    // The scan is the albedo; the palette colour only tints it, so a vermilion
    // trim stays vermilion but gains the grain of real paint.
    material.colorNode = texture(set.color, st).rgb.mul(materialColor)
    material.normalNode = normalMap(texture(set.normal, st))
    const orm = texture(set.orm, st)
    material.aoNode = orm.r
    material.roughnessNode = orm.g.mul(finish.rough)
    if (finish.metal === undefined) material.metalnessNode = orm.b
    // Curtain wall: its glass should mirror the sky as brightly as a shop window does.
    if (c.surface === 'facade') mirror(material)
  }
  coats.set(key, material)
  return material
}
