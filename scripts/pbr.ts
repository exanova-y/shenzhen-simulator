// Fetches CC0 PBR texture sets (ambientCG, Poly Haven) into public/textures/pbr/<name>/ as
// color.jpg, normal.jpg (OpenGL convention, matching three.js) and orm.jpg (AO, Roughness,
// Metalness in R, G, B: the channel order glTF and three.js aoMap/roughnessMap/metalnessMap read).
import { execFileSync } from 'node:child_process'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp, { type Sharp } from 'sharp'

type Source = 'ambientcg' | 'polyhaven'
// `metres` is the fallback when the source publishes no physical size; it is eyeballed from
// the preview against a known feature (grout pitch, window pitch, weave).
type Material = { name: string; source: Source; id: string; metres: number }

const SETS: Material[] = [
  { name: 'pavers', source: 'polyhaven', id: 'granite_tile_03', metres: 1.8 },
  { name: 'asphalt', source: 'ambientcg', id: 'Asphalt025C', metres: 2.5 },
  { name: 'concrete', source: 'ambientcg', id: 'Concrete040', metres: 1.4 },
  { name: 'tiles', source: 'ambientcg', id: 'Tiles133B', metres: 0.6 },
  { name: 'facade', source: 'ambientcg', id: 'Facade006', metres: 26 },
  { name: 'metal', source: 'ambientcg', id: 'Metal009', metres: 1 },
  { name: 'fabric', source: 'ambientcg', id: 'Fabric030', metres: 0.15 },
]

const SIZE = 1024
const QUALITY = 82
const ROOT = new URL('../public/textures/pbr/', import.meta.url).pathname
// Downloads are untrusted archives: they are only unzipped and decoded as images, never run.
const SCRATCH = process.env.PBR_SCRATCH ?? join(tmpdir(), 'pbr')

// Untyped API responses; a wrong shape throws at the first missing field, which is the check we want.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = async (url: string): Promise<any> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}
const bytes = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return Buffer.from(await res.arrayBuffer())
}
const grey = (input: Buffer | string) =>
  sharp(input).resize(SIZE, SIZE).toColourspace('b-w').extractChannel(0).raw().toBuffer()
const flat = (value: number) => Buffer.alloc(SIZE * SIZE, value)

type Maps = { color: Buffer | string; normal: Buffer | string; orm: Buffer }
type Fetched = { maps: Maps; metres: number | null; url: string }

async function ambientcg(id: string): Promise<Fetched> {
  const meta = await json(
    `https://ambientcg.com/api/v2/full_json?id=${id}&include=downloadData,dimensionsData`,
  )
  const asset = meta.foundAssets?.[0]
  if (!asset) throw new Error(`ambientCG asset ${id} not found`)
  const dir = join(SCRATCH, id)
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  const zip = join(dir, 'set.zip')
  await writeFile(zip, await bytes(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`))
  execFileSync('unzip', ['-q', '-o', zip, '-d', dir])
  const files = await readdir(dir)
  const find = (suffix: string) => {
    const f = files.find((n) => n.endsWith(`_${suffix}.jpg`))
    return f ? join(dir, f) : undefined
  }
  const color = find('Color')
  const normal = find('NormalGL')
  const rough = find('Roughness')
  if (!color || !normal || !rough) throw new Error(`${id}: missing Color/NormalGL/Roughness`)
  const ao = find('AmbientOcclusion')
  const metal = find('Metalness')
  const orm = await pack(
    ao ? await grey(ao) : flat(255),
    await grey(rough),
    metal ? await grey(metal) : flat(0),
  )
  const cm = Number(asset.dimensionX) || 0
  return {
    maps: { color, normal, orm },
    metres: cm > 0 ? cm / 100 : null,
    url: `https://ambientcg.com/view?id=${id}`,
  }
}

async function polyhaven(id: string): Promise<Fetched> {
  const [files, info] = await Promise.all([
    json(`https://api.polyhaven.com/files/${id}`),
    json(`https://api.polyhaven.com/info/${id}`),
  ])
  const url = (map: string) => files[map]['1k'].jpg.url as string
  const [color, normal, arm] = await Promise.all(['Diffuse', 'nor_gl', 'arm'].map(url).map(bytes))
  // Poly Haven's "arm" map is already AO/Rough/Metal in R/G/B, so it only needs resizing.
  const orm = await sharp(arm).resize(SIZE, SIZE).removeAlpha().raw().toBuffer()
  const mm = Number(info.dimensions?.[0]) || 0
  return {
    maps: { color, normal, orm },
    metres: mm > 0 ? Math.round(mm) / 1000 : null,
    url: `https://polyhaven.com/a/${id}`,
  }
}

async function pack(r: Buffer, g: Buffer, b: Buffer) {
  const out = Buffer.alloc(SIZE * SIZE * 3)
  for (let i = 0; i < SIZE * SIZE; i++) {
    out[i * 3] = r[i]
    out[i * 3 + 1] = g[i]
    out[i * 3 + 2] = b[i]
  }
  return out
}

const jpeg = (img: Sharp, file: string) =>
  img.jpeg({ quality: QUALITY, mozjpeg: true }).toFile(file)

const rows: string[] = []
const today = new Date().toISOString().slice(0, 10)
for (const set of SETS) {
  const got = set.source === 'ambientcg' ? await ambientcg(set.id) : await polyhaven(set.id)
  const out = join(ROOT, set.name)
  await mkdir(out, { recursive: true })
  const raw = { raw: { width: SIZE, height: SIZE, channels: 3 as const } }
  await Promise.all([
    jpeg(sharp(got.maps.color).resize(SIZE, SIZE).removeAlpha(), join(out, 'color.jpg')),
    jpeg(sharp(got.maps.normal).resize(SIZE, SIZE).removeAlpha(), join(out, 'normal.jpg')),
    jpeg(sharp(got.maps.orm, raw), join(out, 'orm.jpg')),
  ])
  const metres = got.metres ?? set.metres
  const basis = got.metres ? 'source metadata' : 'estimate'
  rows.push(`| ${set.name} | ${set.id} | ${got.url} | CC0 | ${metres} m (${basis}) | ${today} |`)
  console.log(`${set.name.padEnd(9)} ${set.id.padEnd(16)} ${metres} m  (${basis})`)
}

const header = [
  '# PBR texture sources',
  '',
  'Written by `pnpm pbr` (scripts/pbr.ts). Each folder holds `color.jpg`, `normal.jpg`',
  '(OpenGL +Y) and `orm.jpg` (R = ambient occlusion, G = roughness, B = metalness), 1024 px.',
  'Tile is the real-world edge length one texture repeat covers.',
  '',
  '| Set | Asset | Source | License | Tile | Fetched |',
  '| --- | --- | --- | --- | --- | --- |',
]
await writeFile(join(ROOT, 'SOURCES.md'), [...header, ...rows, ''].join('\n'))
