// What the phones and the store loudspeakers play: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { entry, LOOP, PLAYLIST, programme } from '../src/acoustics/catalogue.ts'
import { choose, SONGBOOK } from '../src/acoustics/songbook.ts'
import { amplifiers, BESIDE, cue, OUT, REACH, SHARE } from '../src/street/amplifiers.ts'
import { frontage } from '../src/street/frontage.ts'
import { contains } from '../src/street/polygon.ts'
import { scrolling } from '../src/street/scroll.ts'
import type { Point, Street } from '../src/street/types.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)
const BANGERS = new Set(['广场舞', '王道', '抖音'])
const bays = frontage(street)
// Building entrances come from the leases (entrances.ts), which read amap.json; any set will do.
const doors = new Map(bays.map((_, i) => [i, 'entrance'] as const).filter(([i]) => i % 9 === 0))
const speakers = amplifiers(bays, doors)

test('phones play only the synthesised songs, each banger three times as likely', () => {
  const counts = SONGBOOK.map(() => 0)
  const draws = 140000
  for (let k = 0; k < draws; k++) counts[choose(k / draws)]++
  SONGBOOK.forEach((song, i) => {
    const expected = (BANGERS.has(song.name) ? 3 : 1) / 14
    assert.ok(Math.abs(counts[i] / draws - expected) < 0.002, song.name)
  })
  for (let t = 0; t < 600; t += 3.3) {
    const now = scrolling(4, t)
    if (now) assert.ok(now.song < SONGBOOK.length)
  }
})

test('the playlist loops end to end, every track in turn, each from its middle', () => {
  assert.equal(PLAYLIST.length, 8)
  const half = PLAYLIST.map((song) => entry(song))
  assert.equal(
    LOOP,
    PLAYLIST.reduce((sum, song, i) => sum + song.seconds - half[i], 0),
  )
  assert.deepEqual(programme(0), { index: 0, at: half[0] })
  assert.deepEqual(programme(PLAYLIST[0].seconds - half[0] + 2), { index: 1, at: half[1] + 2 })
  assert.deepEqual(programme(LOOP + 5), programme(5))
  assert.deepEqual(programme(-1), { index: 7, at: PLAYLIST[7].seconds - 1 })
  const heard = new Set<number>()
  for (let t = 0; t < LOOP; t += 30) heard.add(programme(t).index)
  assert.equal(heard.size, PLAYLIST.length)
})

test('about two stores in five have a speaker, never a building entrance', () => {
  const shops = bays.length - doors.size
  assert.ok(shops > 50, `${shops} shops`)
  assert.ok(Math.abs(speakers.length / shops - SHARE) < 0.08, `${speakers.length}/${shops}`)
  for (const speaker of speakers) assert.ok(!doors.has(bays.indexOf(speaker.bay)))
})

test('each speaker stands out on the paving beside its door', () => {
  for (const { bay, at } of speakers) {
    const out = (at[0] - bay.center[0]) * bay.normal[0] + (at[1] - bay.center[1]) * bay.normal[1]
    const along = (at[0] - bay.center[0]) * bay.along[0] + (at[1] - bay.center[1]) * bay.along[1]
    assert.ok(Math.abs(out - OUT) < 1e-9 && Math.abs(along - BESIDE) < 1e-9)
    assert.ok(!contains(bay.building.footprint, at))
  }
})

test('the nearest speaker in reach plays its place in the loop; neighbours differ', () => {
  const from = (here: Point) => (at: Point) => Math.hypot(at[0] - here[0], at[1] - here[1])
  const [a] = speakers
  const near = cue(speakers, from(a.at), 1000)
  assert.ok(near)
  assert.equal(near.key.split(':')[0], '0')
  const { index, at } = programme(1000 + a.phase)
  assert.equal(near.track, PLAYLIST[index])
  assert.equal(near.at, at)
  assert.equal(
    cue(speakers, () => REACH + 1, 1000),
    null,
  )
  const songs = new Set(speakers.map((s) => programme(1000 + s.phase).index))
  assert.ok(songs.size >= PLAYLIST.length / 2, `${songs.size} songs`)
})

test('no speaker stands within reach of a quiet spot; those drawn there move, none doubled up', () => {
  const seat = speakers[Math.floor(speakers.length / 2)].at
  const moved = amplifiers(bays, doors, [seat])
  assert.equal(moved.length, speakers.length, 'none lost')
  for (const { at } of moved)
    assert.ok(Math.hypot(at[0] - seat[0], at[1] - seat[1]) >= REACH, `${at} is in earshot`)
  assert.equal(new Set(moved.map((s) => s.bay)).size, moved.length, 'one cabinet a store')
  // Speakers out of earshot stay put.
  const far = speakers.filter(({ at }) => Math.hypot(at[0] - seat[0], at[1] - seat[1]) >= REACH)
  for (const s of far) assert.ok(moved.some((m) => m.bay === s.bay))
})
