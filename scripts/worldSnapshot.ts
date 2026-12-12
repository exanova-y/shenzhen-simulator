// Writes src/street/world.json: every placer run once over the street, as the game used to
// at load. Run with `pnpm world:snapshot`; it overwrites any edits made in Blender, so only
// to start the world over from the placers.
import { readFileSync, writeFileSync } from 'node:fs'
import { cellOf, inside } from '../src/physics/torus.ts'
import { FLAUTIST } from '../src/street/flautist.ts'
import { plant } from '../src/street/greenery.ts'
import { rectangle } from '../src/street/plotter.ts'
import { posts } from '../src/street/posts.ts'
import { post } from '../src/street/psa.ts'
import { lot, shacks as plots } from '../src/street/shacks.ts'
import { frontage } from '../src/street/storefronts.ts'
import type { Point, Street } from '../src/street/types.ts'
import { canal } from '../src/street/water.ts'
import type { World } from '../src/street/world.ts'
import { ropeways } from '../src/street/zipline.ts'
import { arrays, masts, row } from '../src/street/ziplineSolarCells.ts'
import { serialize } from './worldRecords.ts'

const SEAM_MARGIN = 5 // m from the torus's seams for rooftop things, as Scene.tsx kept them
const STREET = new URL('../src/street/street.json', import.meta.url)
const OUT = new URL('../src/street/world.json', import.meta.url)

const street = JSON.parse(readFileSync(STREET, 'utf8')) as Street
// Inside the torus's cell even when the torus is off, so nothing is cut by a seam.
const cell = cellOf(street)
const within = (margin: number) => (p: Point) => !cell || inside(cell, p, margin)

const planting = plant(street)
const { basins, banks, bridges, seats, boats } = canal(street, within(0))
const spans = ropeways(street, within(SEAM_MARGIN))
const solar = arrays(street, spans)
// Claimed in order, each keeping off what came before: masts, solar rows, shacks, guards.
const taken = [...masts(spans), ...solar.map((r) => rectangle(r.centre, r.angle, ...row(r.panels)))]
const shacks = plots(street, taken, within(SEAM_MARGIN))
const { guards, chairs } = posts(
  street,
  shacks,
  [...taken, ...shacks.map(lot)],
  within(SEAM_MARGIN),
)

const world: World = {
  beds: planting.beds,
  strips: planting.carpets,
  plants: planting.plants,
  water: { basins, banks, bridges, seats },
  boats,
  bays: frontage(street).map(({ building, surface, ...bay }) => ({
    ...bay,
    building: building.id,
    surface: surface.id,
  })),
  spans,
  solar,
  shacks,
  guards,
  chairs,
  psa: post(street),
  flautist: FLAUTIST,
}
writeFileSync(OUT, serialize(world))
const counts = Object.entries(world).map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : 1}`)
console.log(`${counts.join(', ')} → ${OUT.pathname}`)
