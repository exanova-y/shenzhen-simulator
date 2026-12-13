import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix3,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Uint8BufferAttribute,
  Vector3,
} from 'three'
import type { InstancedMesh, Material, Object3D, Texture } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

// The scene as it stands, as one glTF binary for Blender (scripts/sceneBlend.ts). A
// picture, not a working copy: nothing here is read back, world.json stays the source.
// Every mesh is baked to plain triangles in world space, because Blender's importer
// makes an object of each instance and a street's grass is ninety thousand of them.

/**
 * A scanned surface's albedo and how it is laid, left on `userData.scan` by the materials
 * that map it in a node graph (surfaces.ts, relief.ts, sward.ts): node graphs do not
 * export, so the lay is written into the baked UVs instead.
 */
export interface Scan {
  map: Texture
  /** tiles across one unit of the mesh's own UVs */
  repeat?: number
  /** laid flat in a frame of the mesh's own x and y (paving): metres per tile from `origin` */
  planar?: { origin: [number, number]; angle: number; span: number }
  /** laid by world position from whichever side a face looks: metres per tile */
  triplanar?: number
  /** a lift on the albedo, past 1 */
  gain?: number
}
type Source = MeshStandardMaterial & { userData: { scan?: Scan } }

const plain = new Map<Material, MeshStandardMaterial>()

/** The exportable stand-in for a node material: its colour, map, cut-out and gloss. */
function standIn(source: Source): MeshStandardMaterial {
  let material = plain.get(source)
  if (!material) {
    const scan = source.userData.scan
    const map = source.map ?? scan?.map ?? null
    material = new MeshStandardMaterial({
      name: source.name,
      color: source.color instanceof Color ? source.color : CHROMA.sceneGltf.untinted,
      map: map?.image ? map : null,
      roughness: source.roughness ?? 0.8,
      metalness: source.metalness ?? 0,
      alphaTest: source.alphaTest,
      transparent: source.transparent,
      opacity: source.opacity,
      side: source.side,
    })
    // glTF caps a colour factor at 1: the gain rides as an extra, for sceneBlend.py to apply.
    if (scan?.gain) material.userData = { gain: scan.gain }
    plain.set(source, material)
  }
  return material
}

/** Where a scan laid by position puts a vertex: `local` in the mesh's frame, the rest in the world's. */
function lay(scan: Scan, local: Vector3, world: Vector3, normal: Vector3): [number, number] {
  if (scan.planar) {
    const { origin, angle, span } = scan.planar
    const [x, y] = [local.x - origin[0], local.y - origin[1]]
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    return [(x * c + y * s) / span, (-x * s + y * c) / span]
  }
  // As three's triplanarTexture: the plane a face looks along, by its normal's largest part.
  const span = scan.triplanar!
  const [nx, ny, nz] = [Math.abs(normal.x), Math.abs(normal.y), Math.abs(normal.z)]
  if (nx >= ny && nx >= nz) return [world.y / span, world.z / span]
  if (ny >= nz) return [world.z / span, world.x / span]
  return [world.x / span, world.y / span]
}

/** A mesh's triangles in world space, every instance written out. */
function baked(mesh: Mesh, scan: Scan | undefined): BufferGeometry | null {
  const from = mesh.geometry
  const placed = scan?.planar || scan?.triplanar
  const repeat = scan?.repeat ?? 1
  const [position, normal, uv] = [
    from.attributes.position,
    from.attributes.normal,
    from.attributes.uv,
  ]
  if (!position) return null
  const instanced = mesh as InstancedMesh
  const copies = instanced.isInstancedMesh ? instanced.count : 1
  // glTF loses instance tints when copies become triangles. Bake them with
  // per-vertex leaf exposure so roots and crowns keep their contrast.
  const tint = instanced.instanceColor
  const shade = (mesh.material as Material).vertexColors && from.attributes.color
  const n = position.count
  const colors = tint || shade ? new Uint8BufferAttribute(copies * n * 3, 3, true) : null
  const index = from.index
  const corners = index ? index.count : n
  const out = {
    position: new Float32Array(copies * n * 3),
    normal: normal ? new Float32Array(copies * n * 3) : null,
    uv: uv || placed ? new Float32Array(copies * n * 2) : null,
    index: new Uint32Array(copies * corners),
  }
  const [world, turn, v] = [new Matrix4(), new Matrix3(), new Vector3()]
  const [own, local, facing] = [new Matrix4(), new Vector3(), new Vector3()]
  for (let c = 0; c < copies; c++) {
    own.identity()
    if (instanced.isInstancedMesh) instanced.getMatrixAt(c, own)
    world.multiplyMatrices(mesh.matrixWorld, own)
    turn.getNormalMatrix(world)
    for (let i = 0; i < n; i++) {
      const at = c * n + i
      if (colors) {
        for (let k = 0; k < 3; k++) {
          const gain = (tint?.getComponent(c, k) ?? 1) * (shade ? shade.getComponent(i, k) : 1)
          colors.setComponent(at, k, Math.min(1, gain))
        }
      }
      v.fromBufferAttribute(position, i)
        .applyMatrix4(world)
        .toArray(out.position, at * 3)
      if (normal && out.normal)
        v.fromBufferAttribute(normal, i)
          .applyMatrix3(turn)
          .normalize()
          .toArray(out.normal, at * 3)
      if (placed && out.uv) {
        local.fromBufferAttribute(position, i).applyMatrix4(own)
        v.fromArray(out.position, at * 3)
        if (out.normal) facing.fromArray(out.normal, at * 3)
        out.uv.set(lay(scan, local, v, facing), at * 2)
      } else if (uv && out.uv) out.uv.set([uv.getX(i) * repeat, uv.getY(i) * repeat], at * 2)
    }
    for (let i = 0; i < corners; i++)
      out.index[c * corners + i] = c * n + (index ? index.getX(i) : i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(out.position, 3))
  if (colors) geometry.setAttribute('color', colors)
  if (out.normal) geometry.setAttribute('normal', new BufferAttribute(out.normal, 3))
  if (out.uv) geometry.setAttribute('uv', new BufferAttribute(out.uv, 2))
  geometry.setIndex(new BufferAttribute(out.index, 1))
  return geometry
}

/** The nearest name up the tree, since most meshes are anonymous parts of a named thing. */
const named = (object: Object3D | null): string =>
  !object ? 'mesh' : object.name || named(object.parent)

/**
 * Every visible mesh under `root`, baked; sky domes (drawn from inside) are left out.
 * Fine detail hidden only for being far from the camera (Lod.tsx) is taken all the same.
 */
export function flatten(root: Object3D): Group {
  root.updateMatrixWorld(true)
  const flat = new Group()
  const visit = (object: Object3D) => {
    if (!object.visible && !object.userData.near) return
    const mesh = object as Mesh
    const source = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as Source
    if (mesh.isMesh && source && source.side !== BackSide) {
      const geometry = baked(mesh, source.userData.scan)
      if (geometry?.index?.count) {
        const copy = new Mesh(geometry, standIn(source))
        copy.name = named(mesh)
        flat.add(copy)
      }
    }
    object.children.forEach(visit)
  }
  visit(root)
  return flat
}

/** The scene as a .glb, with how much went into it. */
export async function glb(root: Object3D) {
  const flat = flatten(root)
  const triangles = flat.children.reduce((sum, m) => sum + (m as Mesh).geometry.index!.count / 3, 0)
  const file = (await new GLTFExporter().parseAsync(flat, { binary: true })) as ArrayBuffer
  return { file, meshes: flat.children.length, triangles }
}
