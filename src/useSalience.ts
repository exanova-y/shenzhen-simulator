import { useEffect, useSyncExternalStore } from 'react'

/**
 * Only one prompt on screen at a time: each prompt claims the player's
 * attention while it has something to say, and only the most salient claim is
 * drawn. Hidden prompts keep their state (and their keys): they reappear when
 * the one above them is done.
 *
 * Most salient first. What can be done right now beats being told what just
 * happened, which beats a standing nudge. A teardown in progress outranks news
 * so a bump's notice cannot hide the bar mid-hold; idle, it is only a nudge, or
 * a phone carried for long would hide every notice.
 */
export const RANK = [
  'broke', // game over
  'choices', // what can be done to whoever is under the crosshair, or over a counter
  'teardown', // the green bar while E is held
  'notice', // what the walker was just charged for
  'sale', // a sale's takings
  'hint', // a standing nudge: find a screw set, or that E would tear the phone down
  'objective', // the banner: what to do next
] as const

export type Claim = (typeof RANK)[number]

const claims = new Set<Claim>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The claim drawn now, or null when no prompt has anything to say. */
export const foremost = (): Claim | null => RANK.find((claim) => claims.has(claim)) ?? null

/** Claims attention as `claim` while `wants`; true when this prompt is the one to draw. */
export function useSalience(claim: Claim, wants: boolean): boolean {
  useEffect(() => {
    if (!wants) return
    claims.add(claim)
    notify()
    return () => {
      claims.delete(claim)
      notify()
    }
  }, [claim, wants])
  const top = useSyncExternalStore(subscribe, foremost)
  return wants && top === claim
}
