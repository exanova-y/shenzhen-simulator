/**
 * Everything the player can do, and how one thing leads to another, in one
 * file. Two halves:
 *
 *  - MOVES: the body's states and the keys between them, as a graph. Walking,
 *    flying, gliding, climbing, the zipline and the lotus seat are carried out
 *    by walker.ts and lotusPerch.ts; this is their map, kept by hand (the
 *    tests check only that every state can be reached and left). A new way
 *    of moving gets a row here when it is added there.
 *  - The crosshair's choices: what can be done right now to whoever or
 *    whatever is under it (a phone user, Alexey, Jensen, a counter), built from
 *    the stores and offered to the page (Reticle.tsx), which only draws them.
 *    A new interaction is added in `choices` and nowhere else.
 *
 * Above both sits the game's phase (gameController.ts): nothing is offered
 * once the game is over, as the walk controls stop taking keys then.
 */
import { game } from './gameController.ts'
import { audience, GESTURES, type Gesture } from './street/guzeyAudience.ts'
import { fits, hand } from './street/hand.ts'
import { custody } from './street/jensenAwareness.ts'
import { REMARK, retort } from './street/retort.ts'
import type { Stock } from './street/economics.ts'

/** What the walker's body is doing. `over` is the game over: no move leaves it but a restart. */
export type Stance =
  | 'walking'
  | 'running'
  | 'airborne'
  | 'flying' // the flat street only: powered flight
  | 'gliding' // a torus or cylinder only: a wing
  | 'homing' // flying to the beacon
  | 'climbing'
  | 'riding' // a zipline trolley
  | 'perched' // a giant lotus seat, flooded street only
  | 'over'

export interface Move {
  from: Stance[]
  to: Stance
  /** the input, as the help would say it */
  input: string
}

const ON_FOOT: Stance[] = ['walking', 'running']
const FREE: Stance[] = [...ON_FOOT, 'airborne', 'flying', 'gliding', 'homing', 'climbing']

export const MOVES: Move[] = [
  { from: ['walking'], to: 'running', input: 'hold Shift, or double-tap W' },
  { from: ['running'], to: 'walking', input: 'let go of Shift or W' },
  { from: ON_FOOT, to: 'airborne', input: 'Space' },
  { from: ['airborne'], to: 'walking', input: 'land' },
  { from: ['airborne'], to: 'flying', input: 'double-tap Space (flat street)' },
  { from: ['flying'], to: 'airborne', input: 'double-tap Space' },
  { from: ['airborne', 'running'], to: 'gliding', input: 'double-tap Space (torus, cylinder)' },
  { from: ['gliding'], to: 'airborne', input: 'double-tap Space, or settle' },
  {
    from: [...ON_FOOT, 'airborne', 'gliding'],
    to: 'homing',
    input: 'Space with a beacon set (double-click)',
  },
  { from: ['homing'], to: 'airborne', input: 'Space, or arrive' },
  { from: ON_FOOT, to: 'climbing', input: 'W into a tree trunk' },
  { from: ['climbing'], to: 'walking', input: 'S down to the ground' },
  { from: ['climbing'], to: 'airborne', input: 'fall off (a skill issue)' },
  { from: FREE, to: 'riding', input: 'E within reach of a zipline' },
  { from: ['riding'], to: 'airborne', input: 'E or Space, or reach the low mast' },
  { from: ON_FOOT, to: 'perched', input: 'E within reach of a giant lotus' },
  { from: ['perched'], to: 'walking', input: 'E, W, A, S, D or Space' },
  { from: [...FREE, 'riding', 'perched'], to: 'over', input: 'run out of cash' },
  { from: ['over'], to: 'walking', input: 'restart' },
]

/** One thing that can be done at the crosshair; greyed with the reason when it cannot. */
export interface Choice {
  key?: string
  label: string
  act: () => void
  disabled?: boolean
}

/** What the crosshair offers now, and the key for each: E for a lone choice, else 1, 2… */
export interface Offer {
  choices: Choice[]
  keys: string[]
}

const FULL = ' (pockets full)'
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4']

/**
 * The crosshair's choices, nearest first: someone under it comes before the
 * counter behind them. A theft that would need a ninth pocket slot is shown,
 * but greyed: sell something first.
 */
function choices(): Choice[] {
  if (game.phase === 'gameover') return []
  const { canSteal, deals, holdings } = custody.situation
  const take = (label: string, change: Partial<Stock>, act: () => void): Choice =>
    fits(holdings.stock, change) ? { label, act } : { label: label + FULL, act, disabled: true }
  if (retort.candidate !== null)
    return [
      ...(retort.remarkable ? [{ label: `“${REMARK}”`, act: () => void retort.speak() }] : []),
      take('Steal their phone', { phone: 1 }, () => void retort.snatch()),
    ]
  // The firecrackers ("Happy New Year!") are withheld from the menu; the audience still models them.
  const alexey = () =>
    (audience.menu.split(',') as Gesture[])
      .filter((gesture) => gesture !== 'firecrackers')
      .map((gesture) => ({
        // Its own key even when it is the lone choice, so repeat shots stay under one finger.
        key: gesture === 'railgun' ? 'Digit3' : undefined,
        label: GESTURES[gesture].label,
        act: () => void audience.act(gesture),
      }))
  // Alexey aimed at comes before Jensen and the counter; merely in view, after them.
  if (audience.aimed && audience.menu !== '') return alexey()
  if (canSteal) return [take('Steal Jensen’s GPU', { gpu: 1 }, () => void custody.steal())]
  if (deals.length === 0 && audience.menu !== '') return alexey()
  return deals.map((deal) => {
    const why = !deal.affordable
      ? ' (not enough cash)'
      : fits(holdings.stock, deal.change)
        ? ''
        : FULL
    return { label: deal.label + why, act: () => void custody.strike(deal), disabled: !!why }
  })
}

// Rebuilt only when a store it reads changes, so React gets the same object until then.
let offer: Offer = { choices: [], keys: [] }
const listeners = new Set<() => void>()
function refresh(): void {
  const next = choices()
  const keys = next.map((choice, i) => choice.key ?? (next.length === 1 ? 'KeyE' : DIGITS[i]))
  offer = { choices: next, keys }
  listeners.forEach((listener) => listener())
}
for (const store of [retort, audience, custody, hand, game]) store.subscribe(refresh)
refresh()

/** The crosshair's offer, for React (useSyncExternalStore). */
export const affordances = {
  offer: (): Offer => offer,
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}
