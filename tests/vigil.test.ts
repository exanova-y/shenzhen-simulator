import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cellOf, inside } from '../src/physics/torus.ts'
import { surface } from '../src/street/buildingSections.ts'
import { arrays, masts, row } from '../src/street/ziplineSolarCells.ts'
import { rectangle } from '../src/street/plotter.ts'
import { contains, seeded } from '../src/street/polygon.ts'
import { GUARDS, posts } from '../src/street/posts.ts'
import { ropeways } from '../src/street/zipline.ts'
import { lot, shacks } from '../src/street/shacks.ts'
import type { Point, Street } from '../src/street/types.ts'
import { length } from '../src/street/watercooler.ts'
import {
  DWELL,
  feed,
  FEED,
  next,
  POSTURES,
  sentries,
  SONGS,
  stationary,
  VIGIL,
  watch,
} from '../src/street/vigil.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)

test('the guards’ matrix is stochastic, every entry a third', () => {
  for (const from of POSTURES) {
    const sum = POSTURES.reduce((s, to) => s + VIGIL[from][to], 0)
    assert.ok(Math.abs(sum - 1) < 1e-12)
    for (const to of POSTURES) assert.ok(Math.abs(VIGIL[from][to] - 1 / 3) < 1e-12)
  }
  for (const share of stationary()) assert.ok(Math.abs(share - 1 / 3) < 1e-9)
  assert.equal(next('smoke', 0), 'smoke')
  assert.equal(next('smoke', 0.5), 'tiktok')
  assert.equal(next('smoke', 0.99), 'call')
})

test('over a long shift, each posture is drawn about a third of the time', () => {
  const staff = sentries(GUARDS, seeded(3))
  const random = seeded(11)
  const draws = { smoke: 0, tiktok: 0, call: 0 }
  const last = staff.map((s) => s.clock)
  for (let t = 0; t < 6 * 3600; t += 0.5) {
    watch(staff, 0.5, random)
    staff.forEach((s, i) => {
      if (s.clock < last[i]) draws[s.posture]++
      last[i] = s.clock
    })
  }
  const total = draws.smoke + draws.tiktok + draws.call
  assert.ok(total > GUARDS * ((6 * 3600) / DWELL) * 0.8)
  for (const n of Object.values(draws))
    assert.ok(Math.abs(n / total - 1 / 3) < 0.03, `${n}/${total}`)
})

test('a call runs to its last line before the next draw', () => {
  const [s] = sentries(1, seeded(5))
  const random = seeded(9)
  for (let t = 0; t < 600; t += 0.1) {
    const talk = s.talk
    const before = s.clock
    watch([s], 0.1, random)
    // A redraw resets the clock; a call must have run its whole length first.
    if (talk && s.clock < before) assert.ok(before + 0.1 >= Math.max(DWELL, length(talk)))
  }
})

test('ten guards on roofs, clear of masts, solar rows, shacks and each other; chairs under the seated', () => {
  const frame = cellOf(street)
  const keep = frame ? (p: Point) => inside(frame, p, 5) : undefined
  const spans = ropeways(street, keep)
  const taken = [
    ...masts(spans),
    ...arrays(street, spans).map((r) => rectangle(r.centre, r.angle, ...row(r.panels))),
  ]
  const plots = shacks(street, taken, keep)
  const { guards, chairs } = posts(street, plots, [...taken, ...plots.map(lot)], keep)
  assert.equal(guards.length, GUARDS)
  const levels = new Set(street.buildings.map(surface))
  for (const g of guards) {
    assert.ok(levels.has(g.deck))
    assert.ok([...taken, ...plots.map(lot)].every((ring) => !contains(ring, g.at)))
    for (const o of guards)
      if (o !== g) assert.ok(Math.hypot(o.at[0] - g.at[0], o.at[1] - g.at[1]) > 1)
  }
  const seated = guards.filter((g) => g.seated)
  for (const g of seated) assert.ok(chairs.some((c) => c.at === g.at && !c.tipped))
  assert.ok(chairs.length > seated.length, 'some chairs are empty litter')
  assert.ok(
    chairs.some((c) => c.tipped),
    'some are knocked over',
  )
})

test('a TikTok stint plays three five-second clips, a swipe apart, then goes quiet', () => {
  const [s] = sentries(1, seeded(2))
  const random = seeded(4)
  while (s.posture !== 'tiktok') watch([s], DWELL, random)
  assert.equal(s.songs.length, FEED.clips)
  for (const song of s.songs) assert.ok(song >= 0 && song < SONGS)
  const heard: number[] = []
  for (let t = 0; t < DWELL - 0.05; t += 0.05) {
    s.clock = t
    const clip = feed(s)
    if (clip && clip.clip !== heard.at(-1)) heard.push(clip.clip)
    if (clip) assert.ok(clip.offset < FEED.length && clip.song === s.songs[clip.clip])
  }
  assert.deepEqual(heard, [0, 1, 2])
  s.clock = FEED.length + FEED.swipe / 2
  assert.equal(feed(s), null, 'silent while swiping')
  s.clock = DWELL - 0.5
  assert.equal(feed(s), null, 'silent after the third clip')
})
