import { Canvas } from '@react-three/fiber'
import { Atmosphere } from './Weather.tsx'
import { Daylight } from '../rendering/Daylight.tsx'
import { Pipeline } from '../rendering/Pipeline.tsx'
import { PHOTOREAL } from '../rendering/regime.ts'
import { photoreal } from '../rendering/renderer.ts'
import { useEffect, useMemo } from 'react'
import {
  Fleet,
  Relief,
  Throng,
  cellOf,
  inside,
  relief,
  solid,
  torus as wrapped,
} from '../physics/index.ts'
import { crowd, routes } from '../street/crowd.ts'
import { riders } from '../street/escooters.ts'
import { footprint, post } from '../street/psa.ts'
import { FLAUTIST, footprint as spread } from '../street/flautist.ts'
import { ropeways } from '../street/zipline.ts'
import { canal } from '../street/water.ts'
import type { Street } from '../street/types.ts'
import { Buildings } from './Buildings.tsx'
import { Chairs } from './Chairs.tsx'
import { livingCosts } from '../gameController.ts'
import { conscience } from '../street/irresponsibilityScore.ts'
import { fence, fix, occupancy, shake } from './frameSystems.ts'
import { Systems } from './Systems.tsx'
import { walking, Walker } from './walker.ts'
import { footfall } from '../acoustics/footfall.ts'
import { Crowd } from './Crowd.tsx'
import { Executives } from './Executives.tsx'
import type { Detail } from './lodPlants.ts'
import { governed, pixelRatio } from '../rendering/pixelRatioSystem.ts'
import { Guards } from './Guards.tsx'
import { Greenery } from './Greenery.tsx'
import { Ground } from './Ground.tsx'
import { InkPass } from './InkPass.tsx'
import { PsaLoudspeaker } from './PsaLoudspeaker.tsx'
import { Flautist } from './Flautist.tsx'
import { OverviewControls } from './OverviewControls.tsx'
import { Ropeway } from './Zipline.tsx'
import { Scooters } from './Scooters.tsx'
import { Shacks } from './Shack.tsx'
import { useRooftops } from './rooftops.ts'
import { Shops } from './Shops.tsx'
import { Amplifiers } from './AudioFilers.tsx'
import { Playing } from './Playing.tsx'
import { Soundscape } from './Soundscape.tsx'
import { WalkControls } from './WalkControls.tsx'
import type { Weather } from './weather.ts'
import { Water } from './Water.tsx'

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
}

const SEAM_MARGIN = 5 // m

export function Scene({ model, walk, detail, weather, muted, torus }: SceneProps) {
  const reach = Math.max(model.extent.width, model.extent.length)
  const frame = useMemo(() => cellOf(model), [model])
  // The torus bends the world in hand-written GLSL, which WebGPU cannot run.
  const cell = torus && !PHOTOREAL ? frame : null
  // Masts stand inside the torus's cell even when it is off, so the same cables hang in
  // both modes and none is cut by a seam.
  const spans = useMemo(
    () => ropeways(model, frame ? (p) => inside(frame, p, SEAM_MARGIN) : undefined),
    [model, frame],
  )
  useEffect(() => {
    wrapped.cell = cell
    return () => {
      wrapped.cell = null
    }
  }, [cell])
  // Boats keep to the cell too, so the seam never cuts one in two.
  const water = useMemo(
    () => canal(model, frame ? (p) => inside(frame, p) : undefined),
    [model, frame],
  )
  const roofs = useRooftops(model, spans, frame)
  const civic = useMemo(() => post(model), [model])
  const solids = useMemo(
    () =>
      new Relief([
        ...relief(model),
        ...roofs.solids,
        solid('mass', footprint(civic), 4.4, 'metal'),
        solid('mass', spread(FLAUTIST), 1.3, 'wood'),
      ]),
    [model, roofs, civic],
  )
  const throng = useMemo(() => new Throng(crowd(model, solids), solids), [model, solids])
  // Riders honk at the walkers too, read live as the throng moves.
  const fleet = useMemo(
    () => new Fleet(riders(), routes(model, solids), solids, () => throng.agents),
    [model, solids, throng],
  )
  // Everything done each frame that draws nothing, in order; each runs only in its own
  // game phases (gameState.ts). Living costs, the shop counters and the readout's fix are
  // for walking the street, not the developer overview. The walker moves first; the shake goes
  // last, on top of where the walker has pointed the camera.
  const terrain = useMemo(
    () => ({ extent: model.extent, relief: solids, throng, cell, spans }),
    [model, solids, throng, cell, spans],
  )
  // A walker for each time walk mode is entered, as the controls' own state was.
  const walker = useMemo(() => (walk ? new Walker(footfall) : null), [walk])
  const systems = useMemo(
    () => [
      ...(walker ? [walking(walker, terrain)] : []),
      conscience(throng),
      pixelRatio,
      ...(walker ? [livingCosts, fix, fence(model), occupancy(roofs.shacks), shake] : []),
    ],
    [throng, walker, terrain, model, roofs],
  )
  return (
    // The active controls component positions the camera when it mounts.
    // Rendered at 2× or more even on ordinary screens: the ink lines need the
    // extra samples to stay smooth. The governor trades that down toward 1×
    // when frames run over budget. `flat` skips filmic tone mapping, which
    // would grey out the flat pigments.
    <Canvas
      shadows={PHOTOREAL ? 'percentage' : true}
      flat={!PHOTOREAL}
      gl={PHOTOREAL ? photoreal : undefined}
      dpr={governed.dpr}
      camera={{ far: 5000 }}
    >
      {PHOTOREAL ? (
        <Daylight weather={weather} reach={reach} />
      ) : (
        <Atmosphere weather={weather} reach={reach} />
      )}
      {/* Street data is x east / y north / z up; three.js wants y up, north = −z. */}
      <group rotation-x={-Math.PI / 2}>
        <Ground street={model} holes={water.basins} />
        <Water water={water} />
        <Crowd throng={throng} />
        <Scooters fleet={fleet} />
        <Buildings buildings={model.buildings} labelled={!walk} />
        <Shops street={model} />
        <Amplifiers street={model} />
        {walk && <Playing />}
        <Ropeway spans={spans} />
        <Shacks shacks={roofs.shacks} />
        <Chairs chairs={roofs.chairs} />
        <Guards guards={roofs.guards} />
        <Executives spans={spans} />
        <PsaLoudspeaker post={civic} />
        <Flautist />
        <Greenery street={model} detail={detail} />
      </group>
      {PHOTOREAL ? <Pipeline /> : <InkPass cell={cell} />}
      {walk && (
        <Soundscape muted={muted} fleet={fleet} civic={civic} street={model} seats={water.seats} />
      )}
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
