// Lifts the hair off Quaternius's CC0 modular characters (via Poly Pizza) and
// writes each style as a small .glb that fits the crowd's ball heads.
//
//   pnpm hair
import { mkdirSync, writeFileSync } from 'node:fs'
import { parse, read, write } from './glb.ts'
import type { Document, Primitive } from './glb.ts'

interface Source {
  name: string
  /** Poly Pizza file id */
  id: string
  /** the head's materials that are hair */
  hair: string[]
}

const SOURCES: Source[] = [
  { name: 'parted', id: 'e599abbe-7d73-488c-9d7e-3ead281e705c', hair: ['Hair'] },
  { name: 'tousled', id: '90a9e2d4-053f-42f1-99a2-8f5e1180ea7f', hair: ['Hair'] },
  { name: 'ponytail', id: 'f771a536-1c18-4a47-bb56-ceea4b603455', hair: ['Hair'] },
  { name: 'long', id: 'ba7a1955-ea51-4cb9-a561-188bdef0a6c7', hair: ['Hair_Blond'] },
  { name: 'bob', id: '46d6db5a-3c9f-4238-8cdf-8eb7194498dc', hair: ['Red'] },
]

const OUT = new URL('../public/models/hair/', import.meta.url)
// The share of the head's height, from the crown down, taken to be skull
// rather than jaw and neck.
const SKULL = 0.5

/** The sources face -y with z up; the scene's figures face +x. */
const turn = (v: number[]) => v.flatMap((_, i) => (i % 3 ? [] : [-v[i + 1], v[i], v[i + 2]]))

const span = (points: number[], k: number) => {
  const values = points.filter((_, i) => i % 3 === k)
  return [Math.min(...values), Math.max(...values)]
}

/**
 * Centre and radii of the skull the hair was modelled on, from the upper
 * part of the skin. Hair is written relative to it — the skull as a unit
 * sphere at the origin — so the scene can stretch it over any ball head.
 */
function skull(skin: number[]) {
  const [low, top] = span(skin, 2)
  const floor = top - (top - low) * SKULL
  const upper = skin.filter((_, i) => skin[i - (i % 3) + 2] >= floor)
  const [x, y] = [span(upper, 0), span(upper, 1)]
  const radii = [(x[1] - x[0]) / 2, (y[1] - y[0]) / 2]
  const height = (radii[0] + radii[1]) / 2
  return {
    centre: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, top - height],
    radii: [...radii, height],
  }
}

async function extract(source: Source) {
  const response = await fetch(`https://static.poly.pizza/${source.id}.glb`)
  if (!response.ok) throw new Error(`${source.name}: ${response.status}`)
  const document: Document = parse(Buffer.from(await response.arrayBuffer()))
  const { json } = document
  const head = json.meshes.find((mesh) => mesh.name.endsWith('_Head'))
  if (!head) throw new Error(`${source.name}: no head mesh`)
  const made = (primitive: Primitive) => json.materials[primitive.material].name

  const skin = head.primitives
    .filter((primitive) => made(primitive) === 'Skin')
    .flatMap((primitive) => turn(read(document, primitive.attributes.POSITION)))
  const { centre, radii } = skull(skin)

  const part = {
    name: 'hair',
    positions: [] as number[],
    normals: [] as number[],
    indices: [] as number[],
  }
  for (const primitive of head.primitives.filter((p) => source.hair.includes(made(p)))) {
    const base = part.positions.length / 3
    const positions = turn(read(document, primitive.attributes.POSITION))
    part.positions.push(...positions.map((v, i) => (v - centre[i % 3]) / radii[i % 3]))
    part.normals.push(...turn(read(document, primitive.attributes.NORMAL)))
    part.indices.push(...read(document, primitive.indices).map((i) => i + base))
  }
  return part
}

mkdirSync(OUT, { recursive: true })
for (const source of SOURCES) {
  const part = await extract(source)
  const file = write([part])
  writeFileSync(new URL(`${source.name}.glb`, OUT), file)
  const reach = [0, 1, 2].map((k) =>
    span(part.positions, k)
      .map((v) => v.toFixed(2))
      .join('..'),
  )
  console.log(
    `${source.name}.glb  ${Math.round(file.length / 1000)} kB  extent ${reach.join('  ')}`,
  )
}
