// Downloads the 20 shops and restaurants nearest the walking street from AMap
// (高德) into src/street/amap.json, shuffled so placement order is random.
// Needs AMAP_KEY (a Web 服务 key): `op run --env-file .env.op -- pnpm amap:fetch`.
import { writeFile } from 'node:fs/promises'
import { SITE } from '../src/street/site.ts'

const KEY = process.env.AMAP_KEY
if (!KEY) throw new Error('AMAP_KEY is not set')

const COUNT = 20
const RADIUS = 250 // metres; covers the mall stretch inside the slab
// 050000 food and drink, 060000 shopping: the things with shopfronts and sign boards.
const TYPES = '050000|060000'

interface Poi {
  id: string
  name: string
  type: string
  address: string
  location: string
}

async function amap<T>(path: string, query: Record<string, string>): Promise<T> {
  const url = `https://restapi.amap.com${path}?${new URLSearchParams({ key: KEY!, ...query })}`
  const response = await fetch(url)
  const body = (await response.json()) as { status: string; info: string; infocode: string }
  if (body.status !== '1') throw new Error(`AMap ${path}: ${body.info} (${body.infocode})`)
  return body as T
}

// SITE is WGS-84; AMap expects GCJ-02, which is offset by several hundred metres in Shenzhen.
const { locations } = await amap<{ locations: string }>('/v3/assistant/coordinate/convert', {
  locations: `${SITE.origin.lon},${SITE.origin.lat}`,
  coordsys: 'gps',
})

// place/around sorts by distance, so the first pages are the shops on the mall itself.
const seen = new Set<string>()
const pois: Poi[] = []
for (let page = 1; pois.length < COUNT && page <= 4; page++) {
  const { pois: batch } = await amap<{ pois: Poi[] }>('/v5/place/around', {
    location: locations,
    radius: String(RADIUS),
    types: TYPES,
    page_size: '25',
    page_num: String(page),
  })
  for (const poi of batch) {
    if (pois.length < COUNT && !seen.has(poi.name)) {
      seen.add(poi.name)
      pois.push(poi)
    }
  }
  if (batch.length < 25) break
}

// Fisher–Yates; Math.random is enough for a one-off layout.
for (let i = pois.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1))
  ;[pois[i], pois[j]] = [pois[j], pois[i]]
}

const stores = pois.map(({ id, name, type, address, location }) => ({
  id,
  name,
  // "餐饮服务;快餐厅;麦当劳" → "快餐厅"
  category: type.split(';')[1] ?? type.split(';')[0],
  address,
  location,
}))
const out = { attribution: '店铺数据 © 高德地图 AMap', stores }
await writeFile(
  new URL('../src/street/amap.json', import.meta.url),
  JSON.stringify(out, null, 2) + '\n',
)
console.log(`src/street/amap.json: ${stores.length} stores`)
for (const s of stores) console.log(`  ${s.name} · ${s.category}`)
