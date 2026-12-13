import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  AmbientLight,
  BackSide,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three'
import { oceanUniforms } from './ocean.glsl.ts'
import { fragment, vertex } from './weather-2.ts'
import { OPTICS } from '../regime.ts'
import { habitatGroves } from '../default/habitatGroves.ts'
import { PIGMENT } from '../../chroma/palette.ts'
import { ENDCAP, FIRMAMENT, HINTERLAND, SKY } from '../../chroma/gamut.ts'
import { CURVATURE, torus } from '../../physics/index.ts'
import { bound } from './pigmentUniforms.ts'
import { COVERAGE, illumination, relax, SUN_POSITION, type Weather } from '../../scene/weather.ts'

// Inside the camera's far plane (5000) from any camera position, since the dome follows it.
const DOME_RADIUS = 2500

// The photographs hung in the sky (celestial.glsl.ts), with the space round them keyed out.
const photograph = (file: string) => {
  const texture = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/sky/${file}`)
  texture.colorSpace = SRGBColorSpace
  return texture
}

// One sky per page, so a module-level material is shared by every mount.
const sky = new ShaderMaterial({
  vertexShader: vertex,
  fragmentShader: fragment,
  side: BackSide,
  // Leaving depth at the clear value keeps the sky invisible to the ink
  // pass's depth edges, exactly as the flat background was.
  depthWrite: false,
  uniforms: {
    ...oceanUniforms,
    ...bound(FIRMAMENT, HINTERLAND, ENDCAP),
    zenith: { value: new Color(SKY.zenith) },
    horizon: { value: new Color(SKY.horizon) },
    overcast: { value: new Color(SKY.overcast) },
    sun: { value: new Color(SKY.sun) },
    cloudLit: { value: new Color(SKY.cloudLit) },
    cloudShade: { value: new Color(SKY.cloudShade) },
    ink: { value: new Color(PIGMENT.ink) },
    sunDirection: { value: new Vector3(...SUN_POSITION).normalize() },
    coverage: { value: 0 },
    time: { value: 0 },
    habitat: { value: 0 },
    mallAxis: { value: new Vector2(0, -1) },
    tubeRadius: { value: CURVATURE.across },
    astride: { value: 0 },
    moonImage: { value: photograph('moon.png') },
    saturnImage: { value: photograph('saturn.png') },
    marbleImage: { value: photograph('marble.png') },
    nebulaImage: { value: photograph('pismis24.jpg') },
  },
})

const groves = OPTICS === 'ink' ? habitatGroves(sky) : null

// In the ink pass's normal buffer the sky must face the camera, as the old
// background did, or the dome's curvature would trace false lines.
const facing = new MeshBasicMaterial({
  color: new Color(0.5, 0.5, 1),
  side: BackSide,
  depthWrite: false,
})

interface AtmosphereProps {
  weather: Weather
  /** Half-size of the area the sun's shadow must cover, in metres. */
  reach: number
  /** The mall's bearing, radians anticlockwise from east: planets hang down it each way. */
  mall: number
}

// In an O'Neill cylinder the light comes from the stars at both ends (endcap.glsl.ts), low along
// the mall. Two shadow maps cast that way would double the shadow cost and, bent round the tube,
// lay long streaks up the walls; so the ends only light the faces turned to them, and the one
// shadow-casting light stands straight overhead, which leaves a small contact shadow under
// everything. Shares of the sun's strength: overhead, and each end.
const HABITAT_LIGHT = { overhead: 0.55, end: 0.5 }
// Metres: where each end light stands down the mall, and how high (the window's star).
const END_LIGHT = { along: 1150, up: 170 }

/** Sky dome, sunlight and sky light, all driven by one eased cloud cover. */
export function Atmosphere({ weather, reach, mall }: AtmosphereProps) {
  const dome = useRef<Mesh>(null)
  const sunLight = useRef<DirectionalLight>(null)
  const skyLight = useRef<AmbientLight>(null)
  const ends = useRef<(DirectionalLight | null)[]>([])
  const coverage = useRef(COVERAGE[weather])

  useFrame(({ camera }, delta) => {
    coverage.current = relax(coverage.current, COVERAGE[weather], Math.min(delta, 0.1))
    sky.uniforms.coverage.value = coverage.current
    sky.uniforms.time.value += delta
    // Which world the dome stands behind, read each frame as the bend itself is (curvature.ts).
    sky.uniforms.habitat.value = !torus.cell ? 0 : CURVATURE.along > 0 ? 1 : 2
    sky.uniforms.tubeRadius.value = CURVATURE.across
    // Street x east / y north is world x / −z.
    sky.uniforms.mallAxis.value.set(Math.cos(mall), -Math.sin(mall))
    // How far the viewer stands to the side of the mall's axis, which the city strip is centred on.
    const [east, north] = torus.cell?.origin ?? [0, 0]
    sky.uniforms.astride.value =
      -Math.sin(mall) * (camera.position.x - east) + Math.cos(mall) * (-camera.position.z - north)
    dome.current?.position.copy(camera.position)
    const light = illumination(coverage.current)
    const cylinder = sky.uniforms.habitat.value === 2
    if (sunLight.current) {
      sunLight.current.intensity = light.sun * (cylinder ? HABITAT_LIGHT.overhead : 1)
      if (cylinder) sunLight.current.position.set(0, 300, 0.01)
      else sunLight.current.position.set(...SUN_POSITION)
    }
    ends.current.forEach((end, i) => {
      if (!end) return
      end.visible = cylinder
      end.intensity = light.sun * HABITAT_LIGHT.end
      const way = i ? -END_LIGHT.along : END_LIGHT.along
      end.position.set(Math.cos(mall) * way, END_LIGHT.up, -Math.sin(mall) * way)
    })
    if (skyLight.current) skyLight.current.intensity = light.sky
  })

  return (
    <>
      <mesh
        ref={dome}
        material={sky}
        renderOrder={-1}
        frustumCulled={false}
        userData={{ inkMaterial: facing, backdrop: true }}
      >
        <sphereGeometry args={[DOME_RADIUS, 48, 24]} />
      </mesh>
      {groves && <primitive object={groves} />}
      <ambientLight ref={skyLight} />
      <directionalLight
        ref={sunLight}
        position={SUN_POSITION}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={1500}
      />
      {[0, 1].map((i) => (
        <directionalLight key={i} ref={(l) => void (ends.current[i] = l)} visible={false} />
      ))}
    </>
  )
}
