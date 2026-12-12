import { useLayoutEffect, useRef } from 'react'
import type { Object3D } from 'three'
import { seamsAlong, torus } from '../physics/index.ts'
import type { Point } from '../street/types.ts'
import { alternation, variantAt, type Variant } from '../street/alternation.ts'
import type { SceneSystem } from './frameSystems.ts'

// What belongs to one street only, and who must hear which street is about to be drawn.
export const members: Record<Variant, Set<Object3D>> = { paved: new Set(), flooded: new Set() }
const listeners = new Set<(variant: Variant) => void>()

/**
 * Readies the scene to draw `variant`, or both streets at once (to take stock
 * of every mesh before the copies are planned). Called before each render of a
 * copy (images.ts), so one set of meshes serves both streets.
 */
export function present(variant: Variant | 'both') {
  for (const v of ['paved', 'flooded'] as const)
    for (const object of members[v]) object.visible = variant === 'both' || variant === v
  const shown = variant === 'both' ? variantAt(0) : variant
  for (const listener of listeners) listener(shown)
}

/** Hears, before each render, which street is drawn: for what stands differently in each. */
export function useStreetHeard(listener: (variant: Variant) => void) {
  const latest = useRef(listener)
  useLayoutEffect(() => {
    latest.current = listener
  })
  useLayoutEffect(() => {
    const heard = (variant: Variant) => latest.current(variant)
    listeners.add(heard)
    return () => void listeners.delete(heard)
  }, [])
}

/** Steps the walker into the other street each time they cross a seam ahead or behind. */
export function crossing(): SceneSystem {
  let last: Point | null = null
  return {
    name: 'crossing',
    phases: 'always',
    update({ camera }) {
      const at: Point = [camera.position.x, -camera.position.z]
      const cell = torus.cell
      if (last && cell && alternation.alternating && seamsAlong(cell, last, at) % 2 !== 0)
        alternation.crossed = !alternation.crossed
      last = at
    },
  }
}

/**
 * For figures that keep to the lanes: raised to the walkway in copies of the
 * flooded street, at street level in copies of the paved one. Returns the lift
 * for the walker's own street, given figure i's deck height this frame; a
 * figure's own bob is kept in its group's userData.bob.
 */
export function useDeckLift(groups: { current: (Object3D | null)[] }) {
  const decks = useRef<number[]>([])
  useStreetHeard((variant) => {
    // Only copies drawn as the other street need moving; the frame's own pose is already right.
    if (!alternation.alternating) return
    groups.current.forEach((group, i) => {
      if (!group) return
      const lift = variant === 'flooded' ? (decks.current[i] ?? 0) : 0
      group.position.z = lift + (group.userData.bob ?? 0)
      group.updateMatrixWorld(true)
    })
  })
  return (i: number, deck: number) => {
    decks.current[i] = deck
    return variantAt(0) === 'flooded' ? deck : 0
  }
}
