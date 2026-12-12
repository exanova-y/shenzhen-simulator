// Shared steps for turning a scanned shrub (an OBJ of modelled leaves) into a light .glb of
// leaf cards: scripts/pyrrosia.ts and scripts/rhaphiolepis.ts. Fitting one card is leafCard.ts.
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { quantize } from '@gltf-transform/functions'
import type { Card } from './leafCard.ts'

/** A face's corners as [position index, uv index], zero-based. */
export type Face = [number, number][]

export interface Obj {
  /** positions, xyz flat; indices are file-wide */
  v: number[]
  /** per-position vertex colours, rgb flat, if the file has them (Blender's export_colors) */
  col: number[]
  vt: number[]
  /** the faces kept, by material */
  faces: Map<string, Face[]>
}

/** Reads every position and UV, and the faces `keep` accepts, streaming: sources run to 200 MB. */
export async function readObj(
  path: string,
  keep: (object: string, material: string) => boolean,
): Promise<Obj> {
  const obj: Obj = { v: [], col: [], vt: [], faces: new Map() }
  let [object, material] = ['', '']
  for await (const line of createInterface({ input: createReadStream(path) })) {
    if (line.startsWith('v ')) {
      const n = line.slice(2).trim().split(/\s+/).map(Number)
      obj.v.push(n[0], n[1], n[2])
      if (n.length >= 6) obj.col.push(n[3], n[4], n[5])
    } else if (line.startsWith('vt '))
      obj.vt.push(...line.slice(3).trim().split(/\s+/).slice(0, 2).map(Number))
    else if (line.startsWith('o ')) object = line.slice(2).trim()
    else if (line.startsWith('usemtl ')) material = line.slice(7).trim()
    else if (line.startsWith('f ') && keep(object, material)) {
      const face = line
        .slice(2)
        .trim()
        .split(/\s+/)
        .map((corner) => corner.split('/').map(Number))
        .map(([p, t]) => [p - 1, t - 1] as [number, number])
      if (!obj.faces.has(material)) obj.faces.set(material, [])
      obj.faces.get(material)!.push(face)
    }
  }
  return obj
}

/**
 * Faces that share a vertex belong to one part (a leaf, a blossom): position index → uv
 * index. With `byEdge`, only faces that share an edge do: a pair of opposite leaves
 * modelled as touching at one vertex on the stem then comes apart into two leaves.
 */
export function parts(faces: Face[], byEdge = false): Map<number, number>[] {
  const parent = new Map<number, number>()
  const root = (i: number): number => {
    let r = i
    while (parent.get(r) !== undefined && parent.get(r) !== r) r = parent.get(r)!
    parent.set(i, r)
    return r
  }
  // By vertex, each face's vertices join its first. By edge, faces (numbered -1, -2, …)
  // join any earlier face along one of their edges.
  const edges = new Map<string, number>()
  faces.forEach((face, f) => {
    if (!byEdge)
      for (const [p] of face) {
        if (!parent.has(p)) parent.set(p, p)
        parent.set(root(p), root(face[0][0]))
      }
    else {
      parent.set(-1 - f, -1 - f)
      face.forEach(([p], i) => {
        const q = face[(i + 1) % face.length][0]
        const key = p < q ? `${p},${q}` : `${q},${p}`
        const other = edges.get(key)
        if (other === undefined) edges.set(key, -1 - f)
        else parent.set(root(-1 - f), root(other))
      })
    }
  })
  const grouped = new Map<number, Map<number, number>>()
  for (const [f, face] of faces.entries()) {
    const id = root(byEdge ? -1 - f : face[0][0])
    if (!grouped.has(id)) grouped.set(id, new Map())
    for (const [p, t] of face) grouped.get(id)!.set(p, t)
  }
  return [...grouped.values()]
}

const unit = (a: number[]) => {
  const l = Math.hypot(...a) || 1
  return a.map((x) => x / l)
}

export interface Geometry {
  position: number[]
  normal: number[]
  uv: number[]
  index: number[]
  /** metres, x × y (up) × z */
  size: number[]
}

/**
 * The cards as one mesh, centred on its base and scaled by `scale` to metres. Each card's
 * normal is bent halfway toward the outward radius, so the crown shades as one rounded
 * mass rather than as confetti.
 */
export function mound(cards: Card[], scale: number): Geometry {
  const all = cards.flatMap((card) => card.corners)
  const lo = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k])))
  const hi = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])))
  const centre = [(lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * 0.35, (lo[2] + hi[2]) / 2]
  const g: Geometry = { position: [], normal: [], uv: [], index: [], size: [] }
  for (const { corners, uv: st } of cards) {
    const [a, b, , d] = corners
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const face = unit([
      e1[1] * e2[2] - e1[2] * e2[1],
      e1[2] * e2[0] - e1[0] * e2[2],
      e1[0] * e2[1] - e1[1] * e2[0],
    ])
    const mid = [0, 1, 2].map((k) => corners.reduce((s, p) => s + p[k], 0) / 4)
    const out = unit(mid.map((x, k) => x - centre[k]))
    const facing = face[0] * out[0] + face[1] * out[1] + face[2] * out[2] < 0 ? -1 : 1
    const bent = unit(face.map((x, k) => x * facing + out[k]))
    const base = g.position.length / 3
    corners.forEach((p, i) => {
      g.position.push(
        (p[0] - centre[0]) * scale,
        (p[1] - lo[1]) * scale,
        (p[2] - centre[2]) * scale,
      )
      g.normal.push(...bent)
      g.uv.push(...st[i])
    })
    g.index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  g.size = hi.map((x, k) => (x - lo[k]) * scale)
  return g
}

/** Writes the mesh with one cut-out, double-sided leaf material (WebP maps) as a .glb. */
export async function writeGlb(
  out: string,
  name: string,
  g: Geometry,
  maps: { color: Uint8Array; normal?: Uint8Array },
): Promise<void> {
  const doc = new Document()
  doc.createExtension(EXTTextureWebP).setRequired(true)
  const buffer = doc.createBuffer()
  const accessor = (
    array: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
    type: 'VEC3' | 'VEC2' | 'SCALAR',
  ) => doc.createAccessor().setArray(array).setType(type).setBuffer(buffer)
  const texture = (label: string, image: Uint8Array) =>
    doc.createTexture(label).setImage(image).setMimeType('image/webp')
  const material = doc
    .createMaterial(`${name} leaf`)
    .setBaseColorTexture(texture('leaf', maps.color))
    .setAlphaMode('MASK')
    .setAlphaCutoff(0.5)
    .setDoubleSided(true)
    .setRoughnessFactor(0.6)
    .setMetallicFactor(0)
  if (maps.normal) material.setNormalTexture(texture('leaf normal', maps.normal))
  const primitive = doc
    .createPrimitive()
    .setAttribute('POSITION', accessor(new Float32Array(g.position), 'VEC3'))
    .setAttribute('NORMAL', accessor(new Float32Array(g.normal), 'VEC3'))
    .setAttribute('TEXCOORD_0', accessor(new Float32Array(g.uv), 'VEC2'))
    .setIndices(accessor(new Uint32Array(g.index), 'SCALAR'))
    .setMaterial(material)
  const mesh = doc.createMesh(name).addPrimitive(primitive)
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh))
  doc.createExtension(KHRMeshQuantization)
  await doc.transform(quantize())
  await new NodeIO().registerExtensions([EXTTextureWebP, KHRMeshQuantization]).write(out, doc)
}
