// Downloads raw OpenStreetMap data around the site into data/osm.json.
import { writeFile } from 'node:fs/promises'
import { SITE, boundingBox } from '../src/street/site.ts'

// The map endpoint returns a way only if one of its nodes is inside the box,
// so the margin is what catches large buildings that merely overlap the site.
const MARGIN = 150
const { west, south, east, north } = boundingBox(SITE, MARGIN)
const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${west},${south},${east},${north}`

const response = await fetch(url, { headers: { 'User-Agent': 'osm-fetch-script/1.0' } })
if (!response.ok) throw new Error(`OSM ${response.status}: ${await response.text()}`)
const body = await response.text()
await writeFile(new URL('../data/osm.json', import.meta.url), body)
console.log(`data/osm.json: ${JSON.parse(body).elements.length} elements`)
