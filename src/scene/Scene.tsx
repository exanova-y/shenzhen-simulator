import { Canvas } from '@react-three/fiber'
import { Atmosphere } from './Atmosphere.tsx'
import { Daylight } from '../rendering/Daylight.tsx'
import { Pipeline } from '../rendering/Pipeline.tsx'
import { PHOTOREAL } from '../rendering/regime.ts'
import { photoreal } from '../rendering/renderer.ts'
import { useEffect, useMemo } from 'react'
import { Relief } from '../physics/collision.ts'
import { relief, solid } from '../physics/relief.ts'
import { cellOf, inside } from '../physics/torus.ts'
import { Fix } from './Fix.tsx'
import { Fleet } from '../physics/swerve.ts'
import { Throng } from '../physics/throng.ts'
import { crowd, routes } from '../street/crowd.ts'
import { riders } from '../street/fleet.ts'
import { footprint, post } from '../street/civic.ts'
import { FLAUTIST, footprint as spread } from '../street/flautist.ts'
import { ropeways } from '../street/ropeway.ts'
import { canal } from '../street/water.ts'
import type { Street } from '../street/types.ts'
import { Buildings } from './Buildings.tsx'
import { Chairs } from './Chairs.tsx'
import { Conscience } from './Conscience.tsx'
import { Crowd } from './Crowd.tsx'
import { Executives } from './Executives.tsx'
import type { Detail } from './flora.ts'
import { Governor } from './Governor.tsx'
import { Guards } from './Guards.tsx'
import { governed } from './governed.ts'
import { Greenery } from './Greenery.tsx'
import { Ground } from './Ground.tsx'
import { InkPass } from './InkPass.tsx'
import { Loudspeaker } from './Loudspeaker.tsx'
import { Pitch } from './Pitch.tsx'
import { Occupancy } from './Occupancy.tsx'
import { OverviewControls } from './OverviewControls.tsx'
import { Ropeway } from './Ropeway.tsx'
import { Scooters } from './Scooters.tsx'
import { Shake } from './Shake.tsx'
import { Shacks } from './Shack.tsx'
import { useRooftops } from './rooftops.ts'
import { Shops } from './Shops.tsx'
import { Amplifiers } from './Amplifiers.tsx'
import { Playing } from './Playing.tsx'
import { Fence } from './Fence.tsx'
import { Soundscape } from './Soundscape.tsx'
import { topology } from './topology.ts'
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
    topology.cell = cell
    return () => {
      topology.cell = null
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
        <Conscience throng={throng} />
        <Scooters fleet={fleet} />
        <Buildings buildings={model.buildings} labelled={!walk} />
        <Shops street={model} />
        <Amplifiers street={model} />
        {walk && <Playing />}
        {walk && <Fix />}
        {walk && <Fence street={model} />}
        <Ropeway spans={spans} />
        <Shacks shacks={roofs.shacks} />
        <Chairs chairs={roofs.chairs} />
        <Guards guards={roofs.guards} />
        <Executives spans={spans} />
        <Loudspeaker post={civic} />
        <Pitch />
        <Greenery street={model} detail={detail} />
      </group>
      {PHOTOREAL ? <Pipeline /> : <InkPass cell={cell} />}
      <Governor />
      {walk && (
        <Soundscape muted={muted} fleet={fleet} civic={civic} street={model} seats={water.seats} />
      )}
      {walk && <Occupancy shacks={roofs.shacks} />}
      {walk ? (
        <WalkControls
          extent={model.extent}
          relief={solids}
          throng={throng}
          cell={cell}
          spans={spans}
        />
      ) : (
        <OverviewControls extent={model.extent} />
      )}
      {walk && <Shake />}
    </Canvas>
  )
}
