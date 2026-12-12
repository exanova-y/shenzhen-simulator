import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Line as Polyline,
  LineBasicMaterial,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Group, Mesh, Texture } from 'three'
import { gauge } from '../physics/index.ts'
import { hang, MAST, run, type Anchor, type Span } from '../street/zipline.ts'
import { BOARD, invitation } from './invitation.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { drawsAs, focal, tier } from './girth.ts'

// Thicker than a real 12 mm rope, which at roof distance would be thinner than a pixel.
const CABLE = 0.06 // m, radius
// Cable segments are short so the torus's bend, which moves only vertices, can curve them.
const SEGMENT = 3 // m
const POST = 0.3 // m, square
const PARKED = 0.012 // where an idle trolley waits: just off the high mast

function Mast({ top }: { top: Anchor }) {
  const height = MAST + 0.3
  return (
    <group position={[top[0], top[1], top[2] + 0.3 - height / 2]}>
      {/* Tall and thin, so judged by girth (girth.ts): across the torus a mast too slim to draw
          whole would be a stray tick of ink. It has no hairline; it simply goes. */}
      <mesh castShadow userData={{ girth: POST / 2 }}>
        <boxGeometry args={[POST, POST, height]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
      {/* A cap, so the mast reads as a drawn object and not a stray line on the roof. */}
      <mesh position-z={height / 2}>
        <boxGeometry args={[POST * 2, POST * 2, 0.12]} />
        <Paint color={PIGMENT.vermilion} />
      </mesh>
    </group>
  )
}

/**
 * The sign beside a launch mast, facing along the cable so it reads from the
 * roof on the way to the mast (and, from its back, to whoever looks round mid-ride).
 */
function Sign({ span, text }: { span: Span; text: Texture }) {
  const [x, y, top] = span.high
  const heading = Math.atan2(span.low[1] - span.high[1], span.low[0] - span.high[0])
  return (
    <group position={[x, y, top - MAST]} rotation-z={heading}>
      {/* Turned so the box's y, the texture's up, is the street's up. */}
      <mesh position={[-0.2, 1.75, 1.65]} rotation-x={Math.PI / 2}>
        <boxGeometry args={[0.08, BOARD.height, BOARD.width]} />
        {/* Unlit, like the shop boards, so it stays legible in a tower's shadow. */}
        <meshBasicMaterial map={text} toneMapped={false} />
      </mesh>
      <mesh position={[-0.2, 1.75, 0.45]}>
        <boxGeometry args={[0.12, 0.12, 0.9]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
    </group>
  )
}

/** A trolley on the cable at the origin, running along local x, with the handlebar beneath. */
export function Trolley() {
  return (
    <>
      <mesh>
        <boxGeometry args={[0.36, 0.1, 0.22]} />
        <Paint color={PIGMENT.vermilion} />
      </mesh>
      {/* The handlebar hangs above the rider's eyes, so it shows only on looking up. */}
      <mesh position-z={-0.3}>
        <boxGeometry args={[0.05, 0.6, 0.05]} />
        <Paint color={PIGMENT.ink} />
      </mesh>
      <mesh position-z={-0.16}>
        <boxGeometry args={[0.04, 0.04, 0.26]} />
        <Paint color={PIGMENT.ink} />
      </mesh>
    </>
  )
}

function Line({ span, text }: { span: Span; text: Texture }) {
  const trolley = useRef<Group>(null)
  const wire = useRef<Mesh>(null)
  const hair = useRef<Polyline>(null)
  const { cable, hairline, points } = useMemo(() => {
    const count = Math.ceil(run(span) / SEGMENT)
    const points = Array.from(
      { length: count + 1 },
      (_, i) => new Vector3(...hang(span, i / count)),
    )
    const curve = new CatmullRomCurve3(points)
    const hairline = new Polyline(
      new BufferGeometry().setFromPoints(curve.getPoints(count * 2)),
      new LineBasicMaterial({ color: PIGMENT.granite }),
    )
    // Tagged for girth.ts; the torus street (cull.ts) picks per copy which of the two to draw.
    hairline.userData = { girth: CABLE, hairline: true }
    return { cable: new TubeGeometry(curve, count, CABLE, 5), hairline, points }
  }, [span])
  const heading = Math.atan2(span.low[1] - span.high[1], span.low[0] - span.high[0])
  // The trolley rolls with whoever rides this cable, and waits at the high mast otherwise.
  useFrame(({ camera, size, viewport }) => {
    const t = gauge.ride?.span === span ? gauge.ride.t : PARKED
    trolley.current?.position.set(...hang(span, t))
    if (!wire.current || !hair.current || !trolley.current) return
    // The cable is judged by its nearest stretch, so a span running past the eye stays whole.
    let nearest = Infinity
    for (const p of points) nearest = Math.min(nearest, p.distanceTo(camera.position))
    const chosen = tier(CABLE, nearest, focal(camera, size.height * viewport.dpr))
    // Layers, not visible, so the torus's survey (cull.ts) still finds both and decides per copy.
    wire.current.layers.mask = +drawsAs(wire.current.userData, chosen)
    hair.current.layers.mask = +drawsAs(hair.current.userData, chosen)
    // The trolley is smaller still, so it goes with the tube.
    trolley.current.visible = chosen === 'solid'
  })
  return (
    <>
      <mesh ref={wire} geometry={cable} userData={{ girth: CABLE }}>
        <Paint color={PIGMENT.granite} />
      </mesh>
      <primitive ref={hair} object={hairline} />
      <Mast top={span.high} />
      <Sign span={span} text={text} />
      <Mast top={span.low} />
      <group ref={trolley} position={hang(span, PARKED)} rotation-z={heading}>
        <Trolley />
      </group>
    </>
  )
}

/** The ziplines: a cable, a mast on each roof, a trolley and an inviting sign for every span. */
export function Ropeway({ spans }: { spans: Span[] }) {
  const text = useMemo(() => invitation(), [])
  return spans.map((span, i) => <Line key={i} span={span} text={text} />)
}
