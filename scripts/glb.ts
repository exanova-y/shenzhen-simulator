// Just enough of the binary glTF format to lift a mesh out of one file and
// write a few plain meshes into another.

export interface Part {
  name: string
  positions: number[]
  normals: number[]
  indices: number[]
}

interface Accessor {
  bufferView: number
  byteOffset?: number
  componentType: number
  count: number
  type: 'SCALAR' | 'VEC3'
}

export interface Document {
  json: {
    meshes: { name: string; primitives: Primitive[] }[]
    materials: { name: string }[]
    accessors: Accessor[]
    bufferViews: { byteOffset?: number; byteStride?: number }[]
  }
  bin: Buffer
}

export interface Primitive {
  attributes: { POSITION: number; NORMAL: number }
  indices: number
  material: number
}

const FLOAT = 5126
const UINT = 5125
const READ: Record<number, [(bin: Buffer, at: number) => number, number]> = {
  5123: [(bin, at) => bin.readUInt16LE(at), 2],
  [UINT]: [(bin, at) => bin.readUInt32LE(at), 4],
  [FLOAT]: [(bin, at) => bin.readFloatLE(at), 4],
}

export function parse(file: Buffer): Document {
  const jsonLength = file.readUInt32LE(12)
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8'))
  return { json, bin: file.subarray(20 + jsonLength + 8) }
}

/** Every number of an accessor, flattened. */
export function read({ json, bin }: Document, index: number): number[] {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const [get, size] = READ[accessor.componentType]
  const width = accessor.type === 'VEC3' ? 3 : 1
  const stride = view.byteStride ?? size * width
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const values: number[] = []
  for (let i = 0; i < accessor.count; i++) {
    for (let k = 0; k < width; k++) values.push(get(bin, start + i * stride + k * size))
  }
  return values
}

/** A .glb holding one unlit, unskinned mesh per part, named after it. */
export function write(parts: Part[]): Buffer {
  const chunks: Buffer[] = []
  const bufferViews: object[] = []
  const accessors: object[] = []
  let offset = 0
  const add = (data: Float32Array | Uint32Array, type: string, target: number, bounds = {}) => {
    const bytes = Buffer.from(data.buffer)
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: data instanceof Float32Array ? FLOAT : UINT,
      count: type === 'VEC3' ? data.length / 3 : data.length,
      type,
      ...bounds,
    })
    chunks.push(bytes)
    offset += bytes.length
    return accessors.length - 1
  }
  const axis = (values: number[], k: number) => values.filter((_, i) => i % 3 === k)
  const meshes = parts.map((part) => {
    const bounds = {
      min: [0, 1, 2].map((k) => Math.min(...axis(part.positions, k))),
      max: [0, 1, 2].map((k) => Math.max(...axis(part.positions, k))),
    }
    const POSITION = add(new Float32Array(part.positions), 'VEC3', 34962, bounds)
    const NORMAL = add(new Float32Array(part.normals), 'VEC3', 34962)
    const indices = add(new Uint32Array(part.indices), 'SCALAR', 34963)
    return { name: part.name, primitives: [{ attributes: { POSITION, NORMAL }, indices }] }
  })
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: meshes.map((_, i) => i) }],
    nodes: meshes.map((mesh, i) => ({ name: mesh.name, mesh: i })),
    meshes,
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
  })
  const text = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4, ' '))
  const header = Buffer.alloc(12)
  const total = 12 + 8 + text.length + 8 + offset
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(total, 8)
  const lead = (length: number, kind: string) => {
    const b = Buffer.alloc(8)
    b.writeUInt32LE(length, 0)
    b.write(kind, 4)
    return b
  }
  return Buffer.concat([header, lead(text.length, 'JSON'), text, lead(offset, 'BIN\0'), ...chunks])
}
