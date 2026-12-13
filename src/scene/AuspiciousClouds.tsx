import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { CanvasTexture, Mesh } from 'three'
import { wrap, type Cell } from '../physics/index.ts'
import { billboard } from './bentBillboard.ts'
import { leafNormals } from './models.ts'
import { xiangyun } from './xiangyunCanvas.ts'

// Auspicious clouds drifting down the mall through the habitat's air. In the O'Neill cylinder
// (radius 240 m) the axis is 240 m up, so this band keeps them over the rooftops and below the
// far side's. `across` runs round the whole tube (1508 m about): the clouds lie over the land and
// the sea as well as the city.
const CLOUDS = {
  count: 18,
  variants: 4,
  width: [45, 90], // m
  height: [75, 150], // m
  across: 450, // m each way from the mall's axis
  drift: 1.6, // m/s down the mall
  bob: 3, // m up and down
  period: 40, // s per bob
  seed: 20261212,
}
const PLANE = new PlaneGeometry(1, 1)
/** Painted, so unlit; cut out by alpha and left out of the ink lines: the rim is painted on. */
function look(map: CanvasTexture, aspect: number) {
  const material = new MeshBasicMaterial({
    map,
    alphaTest: 0.5,
    side: DoubleSide,
    toneMapped: false,
  })
  return { material, ink: leafNormals(map), aspect }
}
// Keep the procedural silhouettes until the sheet arrives, including on a failed load.
// Separate canvases keep neighbouring brush strokes out of each other's mipmaps.
const paintings = Array.from({ length: CLOUDS.variants }, (_, i) => xiangyun(CLOUDS.seed + i))
const looks = paintings.map((map) => look(map, 2))
const sheet = new Image()
sheet.onload = () => {
  const w = sheet.naturalWidth / 2
  const h = sheet.naturalHeight / 2
  paintings.forEach((map, i) => {
    const canvas: HTMLCanvasElement = map.image
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(
      sheet,
      (i % 2) * w,
      Math.floor(i / 2) * h,
      w,
      h,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    map.needsUpdate = true
  })
}
sheet.src = `${import.meta.env.BASE_URL}textures/sky/xiangyun.webp`

function scatter(cell: Cell) {
  let a = CLOUDS.seed
  const rand = () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646
  const lerp = ([lo, hi]: number[], u: number) => lo + (hi - lo) * u
  const place = (width: number[], shown: ReturnType<typeof look>) => ({
    along: rand() * cell.period[1],
    across: (rand() * 2 - 1) * CLOUDS.across,
    height: lerp(CLOUDS.height, rand()),
    width: lerp(width, rand()),
    phase: rand() * Math.PI * 2,
    look: shown,
  })
  return Array.from({ length: CLOUDS.count }, (_, i) =>
    place(CLOUDS.width, looks[i % looks.length]),
  )
}

/**
 * The xiangyun of Chinese painting as flat pictures in the air, each turned to the viewer
 * (bentBillboard.ts) and drifting down the mall, tail trailing. Wrapped along the mall round the
 * viewer, so the same few always fill the sky ahead and behind.
 */
export function AuspiciousClouds({ cell }: { cell: Cell }) {
  const clouds = useMemo(() => scatter(cell), [cell])
  const meshes = useRef<(Mesh | null)[]>([])
  const [c, s] = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const heading: [number, number, number] = [c, s, 0]
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime
    // The viewer in the cell's frame: street east/north are world x and −z.
    const [dx, dy] = [camera.position.x - cell.origin[0], -camera.position.z - cell.origin[1]]
    const here = c * dx + s * dy
    clouds.forEach((cloud, i) => {
      const mesh = meshes.current[i]
      if (!mesh) return
      const along = here + wrap(cloud.along + CLOUDS.drift * t - here, cell.period[1])
      const at: [number, number, number] = [
        cell.origin[0] + c * along - s * cloud.across,
        cell.origin[1] + s * along + c * cloud.across,
        cloud.height + CLOUDS.bob * Math.sin((t / CLOUDS.period) * Math.PI * 2 + cloud.phase),
      ]
      const size = {
        width: cloud.width,
        height: cloud.width / cloud.look.aspect,
        bank: 0,
        facesLeft: false,
      }
      billboard(mesh.matrix, camera, at, heading, size)
      mesh.matrixWorldNeedsUpdate = true
    })
  })
  return clouds.map((cloud, i) => (
    <mesh
      key={i}
      ref={(m) => void (meshes.current[i] = m)}
      geometry={PLANE}
      material={cloud.look.material}
      matrixAutoUpdate={false}
      frustumCulled={false}
      userData={{ inkMaterial: cloud.look.ink }}
    />
  ))
}
