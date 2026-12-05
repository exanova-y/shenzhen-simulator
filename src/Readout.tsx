import { useEffect, useState } from 'react'
import { onAir } from './acoustics/onair.ts'
import { telemetry } from './acoustics/telemetry.ts'
import { REACH } from './street/amplifiers.ts'
import { loadFactor } from './physics/aerofoil.ts'
import { instruments } from './physics/flight.ts'
import { RUN_BPM, WALK_BPM } from './physics/gait.ts'
import { gauge, remaining } from './physics/trolley.ts'
import { grade } from './street/ropeway.ts'
import { workload } from './scene/workload.ts'
import { topology } from './scene/topology.ts'
import { locate, walls } from './physics/torus.ts'

const REFRESH = 100 // ms; fast enough to see each step land, slow enough to read
const MOVING = 0.5 // m/s, as in gait.ts
const BUDGET = 1000 / 60 // ms; one frame at 60 fps

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** The torus's wind, named as a weather report does: by where it blows from. */
function breeze(): string[] {
  const w = instruments.wind
  if (!w) return []
  const from = Math.atan2(-w.east, -w.north) // bearing, clockwise from north
  const point = COMPASS[Math.round(from / (Math.PI / 4) + 8) % 8]
  const draft = `${w.up >= 0 ? 'up' : 'down'} ${Math.abs(w.up).toFixed(1)}`
  return [`wind     ${Math.hypot(w.east, w.north).toFixed(1)} m/s from ${point} · ${draft} m/s`]
}

/** The glide's instruments, as a pilot reads them, or nothing on foot. */
function wing(): string[] {
  const g = instruments.glide
  if (!g) return []
  const deg = (rad: number) => `${((rad * 180) / Math.PI).toFixed(0)}°`
  const sink = g.speed * Math.sin(g.path)
  return [
    `airspeed ${g.speed.toFixed(1)} m/s · ${sink >= 0 ? 'climb' : 'sink'} ${Math.abs(sink).toFixed(1)} m/s`,
    `wing     α ${deg(g.attack)} · bank ${deg(g.bank)} · lift ${loadFactor(g).toFixed(2)} g · L/D ${(g.lift / g.drag).toFixed(1)}`,
  ]
}

/** The zipline: the ride, or that one is within reach. */
function cable(): string[] {
  const r = gauge.ride
  if (!r) return gauge.reach ? ['zipline  in reach · E clips on'] : []
  const fall = (-grade(r.span, r.t) * 100).toFixed(0)
  return [
    `zipline  ${r.speed.toFixed(1)} m/s · ${fall} % grade · ${remaining(r).toFixed(0)} m to go · S brakes · E lets go`,
  ]
}

/** Where the walker is: on the map, and on the torus, in its cell and how far from a seam. */
function point(): string[] {
  const f = instruments.fix
  if (!f) return []
  const at = `point    E ${f.east.toFixed(1)} · N ${f.north.toFixed(1)} · up ${f.up.toFixed(1)} m`
  const { cell } = topology
  if (!cell) return [at]
  const [across, along] = locate(cell, [f.east, f.north])
  const seam = Math.min(
    ...walls(cell).map(
      ({ normal, constant }) => normal[0] * f.east + normal[1] * f.north + constant,
    ),
  )
  return [
    `${at} · cell across ${across.toFixed(1)} along ${along.toFixed(1)} m · seam ${seam.toFixed(1)} m`,
  ]
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** What the player is doing: the check on whether a store speaker is really heard. */
function embed(): string {
  const { transport, position, level } = onAir
  if (transport === 'blocked') return 'blocked by autoplay (click or press a key)'
  if (transport !== 'playing') return transport
  return `playing ${clock(position)} · level ${level.toFixed(2)}`
}

/** The store loudspeaker in reach, what it should play, and what the player is doing. */
function speaker(): string {
  const s = telemetry.speaker
  if (!s) return `speaker  none within ${REACH} m`
  const { store, distance, track, at } = s
  return `speaker  #${store} · ${distance.toFixed(1)} m · ${track.title} — ${track.artist} · due ${clock(at)} of ${clock(track.seconds)} · ${embed()}`
}

function lines(): string {
  const { footing, speed, running, cue, count, at, audio } = telemetry
  const moving = speed >= MOVING
  const pace = footing === null || !moving ? 'silent' : `${running ? RUN_BPM : WALK_BPM} bpm`
  const last = cue
    ? `${cue.kind === 'plunge' ? `plunge ${cue.strength.toFixed(2)}` : `step ${cue.footing}`} · #${count} · ${((performance.now() - at) / 1000).toFixed(1)} s ago`
    : 'none yet'
  const { frame, physics } = instruments
  return [
    ...point(),
    `domain   ${footing ?? 'air'}`,
    `speed    ${speed.toFixed(1)} m/s ${moving ? (running ? '(running)' : '(walking)') : '(still)'}`,
    ...wing(),
    ...cable(),
    ...breeze(),
    `cadence  ${pace}`,
    `last cue ${last}`,
    speaker(),
    `audio    ${audio}${audio === 'running' ? '' : ' (click or press a key)'}`,
    `frame    ${frame.toFixed(1)} ms (${(1000 / frame).toFixed(0)} fps${frame > BUDGET * 1.1 ? ', over budget' : ''}) · walker ${physics.toFixed(2)} ms`,
    `drawn    ${workload.views} ${workload.views === 1 ? 'view' : 'views'} · ${workload.calls} calls · ${(workload.triangles / 1e6).toFixed(2)} M triangles · ${workload.submit.toFixed(1)} ms submitting · ${workload.dpr}×`,
  ].join('\n')
}

/** Debug readout of the sound model and the glide: underfoot, pace, last sound, wing, frame time. */
export function Readout() {
  const [text, setText] = useState(lines)
  useEffect(() => {
    const timer = setInterval(() => setText(lines()), REFRESH)
    return () => clearInterval(timer)
  }, [])
  return <pre className="readout">{text}</pre>
}
