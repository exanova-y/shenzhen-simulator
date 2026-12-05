// Fetches the CC0 HDRI that lights the photoreal optics into public/hdri.
// Run: pnpm hdri. Sources are listed in public/hdri/SOURCES.md.
import { mkdir, writeFile } from 'node:fs/promises'

// Canary Wharf: glass towers under thin cloud, morning–afternoon, low
// contrast. The nearest Poly Haven match to Huaqiangbei's hazy tower canyon.
const ASSET = 'canary_wharf'
const RESOLUTION = '2k' // 1k blurs window reflections; 4k is 26 MB

// An untyped API response; a wrong shape throws at the first missing field.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const files: any = await (await fetch(`https://api.polyhaven.com/files/${ASSET}`)).json()
const url: string = files.hdri[RESOLUTION].hdr.url
const body = new Uint8Array(await (await fetch(url)).arrayBuffer())
const dir = new URL('../public/hdri/', import.meta.url)
await mkdir(dir, { recursive: true })
await writeFile(new URL('sky.hdr', dir), body)
await writeFile(
  new URL('SOURCES.md', dir),
  `# HDRI\n\n| file | asset | source | author | license |\n| --- | --- | --- | --- | --- |\n` +
    `| sky.hdr | ${ASSET} (${RESOLUTION}) | https://polyhaven.com/a/${ASSET} | Andreas Mischok | CC0 |\n`,
)
console.log(`public/hdri/sky.hdr  ${(body.length / 1e6).toFixed(1)} MB`)
