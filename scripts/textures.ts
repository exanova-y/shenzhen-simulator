// Writes the hand-inked texture tiles to public/textures. They are plain SVG
// files: edit them by hand or replace them with painted ones of the same name.
import { writeFile } from 'node:fs/promises'
import { flowers, glass, grass, paving, ripples, shrub, water } from './texture/tiles.ts'

for (const [name, draw] of Object.entries({
  paving,
  flowers,
  shrub,
  grass,
  water,
  ripples,
  glass,
})) {
  const body = draw()
  await writeFile(new URL(`../public/textures/${name}.svg`, import.meta.url), body)
  console.log(`public/textures/${name}.svg  ${(body.length / 1024).toFixed(0)} kB`)
}
