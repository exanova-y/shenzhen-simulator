import { Canvas } from '@react-three/fiber'
import { FLOODED, V2 } from '../rendering/regime.ts'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { cellOf, inhabit, torus as wrapped } from '../physics/index.ts'
import { alternation, variantAt } from '../street/alternation.ts'
import { useStreetMechanics } from './streetMechanics.ts'
import { perching } from './lotusPerch.ts'
import { OnlyIn } from './OnlyIn.tsx'
import { crossing } from './variants.ts'
import { WORLD } from '../street/world.ts'
import type { Street } from '../street/types.ts'
import { Buildings } from './Buildings.tsx'
import { Couriers } from './Couriers.tsx'
// Burn rate paused for now: put livingCosts back in the walker's systems below to resume.
// import { livingCosts } from '../gameController.ts'
import { conscience } from '../street/irresponsibilityScore.ts'
import { fence, fix, occupancy, shake } from './frameSystems.ts'
import { Systems } from './Systems.tsx'
import { walking, Walker } from './walker.ts'
import { footfall } from '../acoustics/footfall.ts'
import { Crowd } from './Crowd.tsx'
import { Executives } from './Executives.tsx'
import type { Detail } from './lodPlants.ts'
import { governed, pixelRatio } from '../rendering/pixelRatioSystem.ts'
import { Greenery } from './Greenery.tsx'
import { MachinicFlora } from './MachinicFlora.tsx'
import { Octobots } from './Octobots.tsx'
import { Ground } from './Ground.tsx'
import { PsaLoudspeaker } from './PsaLoudspeaker.tsx'
import { Flautist } from './Flautist.tsx'
import { OverviewControls } from './OverviewControls.tsx'
import { Ropeway } from './Zipline.tsx'
import { SceneGltfExport } from './SceneGltfExport.tsx'
import { Scooters } from './Scooters.tsx'
import { Rooftops } from './Rooftops.tsx'
import { AuspiciousClouds } from './AuspiciousClouds.tsx'
import { ROOFTOPS as roofs } from './rooftops.ts'
import { Shops } from './Shops.tsx'
import { Amplifiers } from './AudioFilers.tsx'
import { Playing } from './Playing.tsx'
import { Soundscape } from './Soundscape.tsx'
import { WalkControls } from './WalkControls.tsx'
import { NarratorArms } from './NarratorArms.tsx'
import { Beacon } from './Beacon.tsx'
import type { Weather } from './weather.ts'
import { Banks, Water } from './Water.tsx'

// Choose the renderer once. Both versions surround the same street and controls.
const { canvas, Lighting, Effects } = V2
  ? (await import('../rendering/photoreal/optics.tsx')).photoreal
  : (await import('../rendering/ink/optics.ts')).ink
const Flood = FLOODED ? (await import('../rendering/ink-v2/Flood.tsx')).Flood : null

interface SceneProps {
  model: Street
  /** Walk at eye level with the keyboard instead of orbiting with the mouse. */
  walk: boolean
  /** How finely plants are drawn. */
  detail: Detail
  /** Sky and light; changes drift in over a few seconds. */
  weather: Weather
  /** Silence the ambience heard while walking. */
  muted: boolean
  /** Join opposite edges of the slab, so the street repeats without end and fades into haze. */
  torus: boolean
  /** With the torus on, draw it as an O'Neill cylinder (straight mall, rolled across) instead. */
  oneill?: boolean
}

export function Scene({ model, walk, detail, weather, muted, torus, oneill = false }: SceneProps) {
  const reach = Math.max(model.extent.width, model.extent.length)
  const frame = useMemo(() => cellOf(model), [model])
  // The torus bends the world in hand-written GLSL, which WebGPU cannot run.
  const cell = torus && !V2 ? frame : null
  // Placed things (street/world.ts) were kept inside the torus's cell even with it off, so
  // the same cables hang in both modes and no boat or shack is cut by a seam.
  const { spans, psa: civic } = WORLD
  useEffect(() => inhabit(oneill ? 'oneill' : 'torus'), [oneill])
  useEffect(() => {
    wrapped.cell = cell
    return () => {
      wrapped.cell = null
    }
  }, [cell])
  const water = useMemo(() => ({ ...WORLD.water, boats: WORLD.boats }), [])
  const { reliefs, throng, fleet, planks, lagoon } = useStreetMechanics(model, civic)
  // ink-v2 starts on the boardwalks; with the torus on, the copies along the mall take turns
  // with paved Huaqiangbei (street/alternation.ts). Each frame's render reads it afresh.
  useLayoutEffect(() => {
    alternation.home = FLOODED ? 'flooded' : 'paved'
    alternation.alternating = FLOODED && !!cell
    if (!alternation.alternating) alternation.crossed = false
  }, [cell])
  // Everything done each frame that draws nothing, in order; each runs only in its own
  // game phases (gameState.ts). Living costs, the shop counters and the readout's fix are
  // for walking the street, not the developer overview. The walker moves first; the shake goes
  // last, on top of where the walker has pointed the camera.
  const terrain = useMemo(
    () => ({
      extent: model.extent,
      // Read each frame: the walker collides with whichever street they are in.
      get relief() {
        return reliefs[variantAt(0)]
      },
      throng,
      cell,
      spans,
    }),
    [model, reliefs, throng, cell, spans],
  )
  // A walker for each time walk mode is entered, as the controls' own state was.
  const walker = useMemo(() => (walk ? new Walker(footfall) : null), [walk])
  const systems = useMemo(
    () => [
      ...(walker ? [walking(walker, terrain), crossing()] : []),
      // After the walk, so a walker sat in a lotus is put back on its seat.
      ...(walker && FLOODED ? [perching(lagoon.lotuses)] : []),
      conscience(throng),
      pixelRatio,
      ...(walker ? [fix, fence(model), occupancy(roofs.shacks), shake] : []),
    ],
    [throng, walker, terrain, model, lagoon],
  )
  return (
    // The active controls component positions the camera when it mounts.
    // Rendered at 2× or more even on ordinary screens: the ink lines need the
    // extra samples to stay smooth. The governor trades that down toward 1×
    // when frames run over budget. `flat` skips filmic tone mapping, which
    // would grey out the flat pigments.
    <Canvas {...canvas} dpr={governed.dpr} camera={{ far: 5000 }}>
      <Lighting weather={weather} reach={reach} mall={frame?.angle ?? 0} />
      {/* Street data is x east / y north / z up; three.js wants y up, north = −z. */}
      <group rotation-x={-Math.PI / 2}>
        <OnlyIn variant="paved">
          <Ground street={model} holes={water.basins} />
          <Banks water={water} />
        </OnlyIn>
        <Water water={water} />
        {Flood && (
          <OnlyIn variant="flooded">
            <Flood street={model} water={water} planks={planks} lagoon={lagoon} detail={detail} />
          </OnlyIn>
        )}
        <Crowd throng={throng} />
        <Octobots throng={throng} reliefs={reliefs} fleet={fleet} />
        <Scooters fleet={fleet} />
        <Buildings buildings={model.buildings} labelled={!walk} />
        {/* In the flooded street the shops are sampans instead (Flood.tsx). */}
        <OnlyIn variant="paved">
          <Shops street={model} />
        </OnlyIn>
        <Amplifiers street={model} />
        {walk && <Playing />}
        <Ropeway spans={spans} />
        <Rooftops street={model} cell={frame} />
        {frame && !V2 && <AuspiciousClouds cell={frame} />}
        <Executives spans={spans} />
        {/* Ink Huaqiangbei only: v2 and the flooded street have no shopfronts to deliver to. */}
        {!V2 && (
          <OnlyIn variant="paved">
            <Couriers />
          </OnlyIn>
        )}
        <PsaLoudspeaker post={civic} />
        <Flautist />
        <OnlyIn variant="paved">
          <Greenery detail={detail} />
          <MachinicFlora />
        </OnlyIn>
        {walker && oneill && cell && <Beacon terrain={terrain} />}
      </group>
      <Effects cell={cell} />
      {import.meta.env.DEV && <SceneGltfExport />}
      {walk && (
        <Soundscape muted={muted} fleet={fleet} civic={civic} street={model} seats={water.seats} />
      )}
      {walker && <NarratorArms />}
      {walker ? (
        <WalkControls walker={walker} terrain={terrain} />
      ) : (
        <OverviewControls extent={model.extent} />
      )}
      {/* After the controls, so the systems see where the camera has just been put. */}
      <Systems systems={systems} />
    </Canvas>
  )
}
