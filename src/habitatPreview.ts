import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { HILLSIDE, SPRING } from './chroma/palette.ts'

const status = document.querySelector('output')!

async function preview() {
  const scene = new Scene()
  scene.background = new Color(SPRING.steelBlue)
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.domElement.setAttribute('aria-label', 'Habitat preview. Drag to orbit, scroll to zoom.')

  const camera = new PerspectiveCamera(35, 1, 0.25, 6000)
  const controls = new OrbitControls(camera, renderer.domElement)
  // Blender already curved the street. Only convert the camera and aim from
  // east/north/up to glTF's east/up/south, leaving the model in its own frame.
  controls.minDistance = 1
  controls.maxDistance = 3600
  let lens = 22

  const sun = new DirectionalLight(SPRING.sandstone, 2.1)
  sun.position.set(-290, 500, 220)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera, {
    left: -265,
    right: 265,
    bottom: -270,
    top: 270,
    near: 1,
    far: 1050,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  // The city is static. Cache this single sun map, leaving the enclosing
  // shell out so it does not block the light from reaching the street.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  scene.add(sun, new HemisphereLight(SPRING.sky2, HILLSIDE.sage, 1.15))
  // Give polished surfaces something to reflect without a second asset download.
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.5
  room.dispose()
  pmrem.dispose()

  const url = `${import.meta.env.BASE_URL}models/habitat.glb`
  const model = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(url, ({ loaded, total }) => {
      if (total) status.textContent = `Loading habitat… ${Math.round((loaded / total) * 100)}%`
    })
  model.scene.traverse((obj) => {
    if (obj instanceof Mesh) {
      obj.castShadow = ['City', 'marble'].includes(obj.material.name)
      obj.receiveShadow = true
    }
  })
  scene.add(model.scene)

  // A static export only needs another frame when the view changes.
  const draw = () => renderer.render(scene, camera)
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    // Match the horizontal Blender lens, retaining a usable view on phones.
    camera.fov = Math.min(85, MathUtils.radToDeg(2 * Math.atan(18 / lens / camera.aspect)))
    camera.updateProjectionMatrix()
    draw()
  }
  controls.addEventListener('change', draw)
  window.addEventListener('resize', resize)
  const canal = document.querySelector<HTMLButtonElement>('#canal')!
  const axis = document.querySelector<HTMLButtonElement>('#axis')!
  function frame(aerial: boolean) {
    const pose = model.scene.userData[aerial ? 'axis' : 'canal']
    camera.position.fromArray(pose.eye)
    controls.target.fromArray(pose.target)
    lens = pose.lens
    controls.update()
    resize()
    canal.setAttribute('aria-pressed', String(!aerial))
    axis.setAttribute('aria-pressed', String(aerial))
  }
  canal.disabled = axis.disabled = false
  canal.onclick = () => frame(false)
  axis.onclick = () => frame(true)
  frame(location.hash === '#axis')
  status.replaceWith(renderer.domElement)
}

preview().catch((error) => {
  status.textContent = 'Unable to load the habitat preview.'
  console.error(error)
})
