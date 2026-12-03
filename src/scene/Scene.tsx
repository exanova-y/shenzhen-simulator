import { Canvas } from '@react-three/fiber'
import { Atmosphere } from './Atmosphere.tsx'
import { useMemo } from 'react'
import { Relief } from '../physics/collision.ts'
import { relief } from '../physics/relief.ts'
import { canal } from '../street/water.ts'
import type { Street } from '../street/types.ts'
import { Buildings } from './Buildings.tsx'
import { Crowd } from './Crowd.tsx'
import type { Detail } from './flora.ts'
import { Greenery } from './Greenery.tsx'
import { Ground } from './Ground.tsx'
import { InkPass } from './InkPass.tsx'
import { OverviewControls } from './OverviewControls.tsx'
import { Shops } from './Shops.tsx'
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
}

export function Scene({ model, walk, detail, weather, muted }: SceneProps) {
  const reach = Math.max(model.extent.width, model.extent.length)
  const water = useMemo(() => canal(model), [model])
  const solids = useMemo(() => new Relief(relief(model)), [model])
  return (
    // The active controls component positions the camera when it mounts.
    // Rendered at 2× or more even on ordinary screens: the ink lines need the
    // extra samples to stay smooth. `flat` skips filmic tone mapping, which
    // would grey out the flat pigments.
    <Canvas
      shadows
      flat
      dpr={Math.min(3, Math.max(2, window.devicePixelRatio))}
      camera={{ far: 5000 }}
    >
      <Atmosphere weather={weather} reach={reach} />
      {/* Street data is x east / y north / z up; three.js wants y up, north = −z. */}
      <group rotation-x={-Math.PI / 2}>
        <Ground street={model} holes={water.basins} />
        <Water water={water} />
        <Crowd street={model} />
        <Buildings buildings={model.buildings} labelled={!walk} />
        <Shops street={model} />
        <Greenery street={model} detail={detail} />
      </group>
      <InkPass />
      {walk && <Soundscape street={model} muted={muted} />}
      {walk ? (
        <WalkControls extent={model.extent} relief={solids} />
      ) : (
        <OverviewControls extent={model.extent} />
      )}
    </Canvas>
  )
}
