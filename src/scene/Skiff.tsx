import { useEffect, useState } from 'react'
import { Matrix4 } from 'three'
import type { BufferGeometry, Mesh } from 'three'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'

/**
 * The boats as a model: a rowing skiff with oars (public/models/SOURCES.md).
 * While it loads, or if it fails to, useSkiff gives null and Sampan draws the
 * boat it builds itself.
 */
const FILE = 'models/boat.obj'
// Metres, bow to stern: the built sampan's, so the berth and the deck the walker stands on still fit.
const LENGTH = 4.6
// As measured in the file: its long axis is z, from STERN to BOW; y is up, KEEL the lowest point.
const MODEL = { stern: -296.617, bow: 340.717, keel: -54.2 }
// Metres the keel is sunk below the built hull's, which puts the model's deck boards at the
// built deck's height (physics/deck.ts), so feet and cargo rest on what is drawn.
const SINK = 0.14

/** The file's frame (y up, bow along +z, in its own units) to the boat's (z up, bow along +x, metres). */
function berth(): Matrix4 {
  const scale = LENGTH / (MODEL.bow - MODEL.stern)
  const middle = (MODEL.bow + MODEL.stern) / 2
  // Columns are where the file's x, y and z axes go: across, up, and forward.
  const turn = new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)
  return new Matrix4()
    .makeTranslation(0, 0, -SINK)
    .multiply(new Matrix4().makeScale(scale, scale, scale))
    .multiply(turn)
    .multiply(new Matrix4().makeTranslation(0, -MODEL.keel, -middle))
}

let loading: Promise<BufferGeometry[] | null> | undefined

function load(): Promise<BufferGeometry[] | null> {
  loading ??= new OBJLoader()
    .loadAsync(import.meta.env.BASE_URL + FILE)
    .then((model) => {
      const frame = berth()
      const parts: BufferGeometry[] = []
      model.traverse((child) => {
        const geometry = (child as Mesh).geometry
        if (geometry?.getAttribute('position')?.count) parts.push(geometry.applyMatrix4(frame))
      })
      // The dev server answers a missing file with the app's page, which parses to nothing.
      return parts.length ? parts : null
    })
    .catch(() => null)
  return loading
}

/** The skiff's parts in the boat's frame, or null while loading and where the file is absent. */
export function useSkiff(): BufferGeometry[] | null {
  const [parts, setParts] = useState<BufferGeometry[] | null>(null)
  useEffect(() => {
    let live = true
    void load().then((loaded) => live && setParts(loaded))
    return () => {
      live = false
    }
  }, [])
  return parts
}

export function Skiff({ parts }: { parts: BufferGeometry[] }) {
  return parts.map((geometry, i) => (
    <mesh key={i} geometry={geometry} castShadow receiveShadow>
      <Paint color={PIGMENT.wood} />
    </mesh>
  ))
}
