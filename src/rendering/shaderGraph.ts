import { describe } from './shaderGraphLabels.ts'
import type { Loose } from './shaderGraphLabels.ts'

/**
 * A v2 material as the graph it is. Every TSL material is a tree of node
 * objects (texture, noise, mix, uniform…) hung on a few slots of the material
 * (colorNode, normalNode…); this walks those trees and lays them out left to
 * right, inputs to outputs, the way a shader-graph editor draws them. Read
 * off the live material, so it shows what is running, not what was intended.
 */
export interface Vertex {
  id: string
  title: string
  detail?: string
  /** '#rrggbb', for a colour */
  swatch?: string
  /** input: a plain material property; output: a slot the lighting reads */
  kind: 'input' | 'op' | 'output'
  /** steps back from the outputs, and position down the page, in rows */
  column: number
  row: number
}

export interface Wire {
  from: string
  to: string
  /** which input of `to` this feeds, e.g. "a" */
  port?: string
}

export interface Graph {
  vertices: Vertex[]
  wires: Wire[]
  /** nodes left out because the graph hit MAX */
  hidden: number
}

type Bag = Record<string, unknown>

/** The slots worth drawing, in the order a lit surface is usually read. */
const SLOTS: [slot: string, title: string][] = [
  ['colorNode', 'Base Colour'],
  ['normalNode', 'Normal'],
  ['roughnessNode', 'Roughness'],
  ['metalnessNode', 'Metallic'],
  ['aoNode', 'Ambient Occlusion'],
  ['emissiveNode', 'Emission'],
  ['opacityNode', 'Opacity'],
  ['positionNode', 'Vertex Position'],
]
// A noise function alone is a few hundred nodes once built; past this the picture stops helping.
const MAX = 160
// Not inputs: a call's built body (the function's insides) and a uniform's bookkeeping group.
const SKIP = new Set(['outputNode', 'groupNode', 'shaderNode'])

const isNode = (x: unknown): x is Loose => !!x && (x as Bag).isNode === true

/** What a slot falls back to when no node is set: the material's plain properties. */
function fallback(slot: string, m: Bag): Omit<Vertex, 'column' | 'row'>[] {
  const prop = (name: string, detail: string, swatch?: string) => ({
    id: `prop:${name}`,
    title: name,
    detail,
    swatch,
    kind: 'input' as const,
  })
  const file = (t: unknown) => describe({ type: 'TextureNode', value: t } as never).detail ?? ''
  const hex = (c: unknown) => `#${(c as { getHexString(): string }).getHexString()}`
  if (slot === 'colorNode') {
    const out = m.color ? [prop('color', hex(m.color), hex(m.color))] : []
    return m.map ? [...out, prop('map', file(m.map))] : out
  }
  if (slot === 'normalNode') {
    return [m.normalMap ? prop('normalMap', file(m.normalMap)) : prop('normal', 'geometry')]
  }
  if (slot === 'roughnessNode' && typeof m.roughness === 'number') {
    return [prop('roughness', String(m.roughness))]
  }
  if (slot === 'metalnessNode' && typeof m.metalness === 'number') {
    return [prop('metalness', String(m.metalness))]
  }
  return []
}

export function graphOf(material: object): Graph {
  const m = material as Bag
  const vertices = new Map<string, Vertex>()
  const wires: Wire[] = []
  let rows = 0
  let hidden = 0

  /** Adds a node and everything feeding it; a leaf takes the next free row, a parent sits amid its inputs. */
  const place = (node: Loose): Vertex | null => {
    const known = vertices.get(node.uuid)
    if (known) return known
    if (vertices.size >= MAX) {
      hidden++
      return null
    }
    const vertex: Vertex = { id: node.uuid, ...describe(node), kind: 'op', column: 0, row: 0 }
    vertices.set(vertex.id, vertex)
    const own: number[] = []
    for (const { property, index, childNode } of node._getChildren()) {
      if (SKIP.has(property)) continue
      // An input shared with a node already drawn keeps its place; only new ones pull this node toward them.
      const fresh = !vertices.has(childNode.uuid)
      const child = place(childNode)
      if (!child) continue
      const port = property.replace(/Nodes?$/, '') + (index === undefined ? '' : `[${index}]`)
      wires.push({ from: child.id, to: vertex.id, port })
      if (fresh) own.push(child.row)
    }
    vertex.row = own.length ? own.reduce((a, b) => a + b) / own.length : rows++
    return vertex
  }

  for (const [slot, title] of SLOTS) {
    const source = m[slot]
    const inputs = isNode(source)
      ? [place(source)]
      : fallback(slot, m).map((v) => {
          const vertex = { ...v, column: 0, row: rows++ }
          vertices.set(vertex.id, vertex)
          return vertex
        })
    const fed = inputs.filter((v): v is Vertex => !!v)
    if (!fed.length) continue
    const row = fed.reduce((sum, v) => sum + v.row, 0) / fed.length
    vertices.set(`out:${slot}`, { id: `out:${slot}`, title, kind: 'output', column: 0, row })
    for (const v of fed) wires.push({ from: v.id, to: `out:${slot}` })
  }

  // A node's column is its longest path to an output, so every wire runs left to right.
  for (let pass = 0, moved = true; moved && pass < MAX; pass++) {
    moved = false
    for (const { from, to } of wires) {
      const [a, b] = [vertices.get(from)!, vertices.get(to)!]
      if (a.column < b.column + 1) {
        a.column = b.column + 1
        moved = true
      }
    }
  }
  return { vertices: [...vertices.values()], wires, hidden }
}

/** How a graph is summed up in a heading: its size, and what was left out. */
export const tally = (graph: Graph) =>
  `${graph.vertices.length} nodes${graph.hidden ? `, ${graph.hidden} more not drawn` : ''}`
