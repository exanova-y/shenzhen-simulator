/**
 * The page's one game: changes its phase and announces what happens in it.
 * The stores under street/ each keep their own corner (pockets, score, living
 * costs, objective) and know nothing of this file; the controller watches them
 * and turns their changes into announcements, so that is done in one place
 * and nothing else has to compare timestamps to learn that a card was sold.
 *
 *   loading ──arrive──▶ playing ──out of cash──▶ gameover ──restart──▶ playing
 *
 * What the player can do within a phase, and how one move leads to another, is in affordances.ts.
 */
import { GameState, type System } from './gameState.ts'
import { burn } from './street/burnRate.ts'
import { ledger } from './street/irresponsibilityScore.ts'
import { custody, type Situation } from './street/jensenAwareness.ts'
import { retort } from './street/retort.ts'
import { audience, saying } from './street/guzeyAudience.ts'
import { airtime, RAILGUN } from './physics/railgunImpulse.ts'

export const game = new GameState()

/** The street has loaded (Loader.tsx): play begins. Ignored once playing. */
export const arrive = (): boolean => game.transition('playing')

/** A fresh start after a game over: the stake again, empty pockets, the first objective. */
export function restart(): boolean {
  if (game.phase !== 'gameover') return false
  // Announced first: each store that starts over does so on hearing it, before play resumes.
  game.announce({ kind: 'restarted' })
  return game.transition('playing')
}

// A frame longer than this is a stalled tab, not time lived.
const STALL = 0.1 // s

/** Rent, noodles, the metro (burnRate.ts). Time only costs money while playing: not under the loader. */
export const livingCosts: System<unknown> = {
  name: 'living costs',
  phases: ['playing'],
  update: (_, dt) => burn.tick(Math.min(dt, STALL)),
}

game.on('restarted', () => burn.restart())

burn.subscribe(() => {
  if (burn.broke) game.transition('gameover')
})

// The pockets say what they hold, not what happened; the difference from last time is the news.
let before: Situation = custody.situation
custody.subscribe(() => {
  const now = custody.situation
  const last = before
  before = now
  const gained = (item: keyof Situation['holdings']['stock']) =>
    now.holdings.stock[item] - last.holdings.stock[item]
  const yuan = now.holdings.yuan - last.holdings.yuan
  if (now.robbedAt !== null && now.robbedAt !== last.robbedAt)
    game.announce({ kind: 'stole', item: 'gpu' })
  else if (now.soldAt !== null && now.soldAt !== last.soldAt)
    game.announce({ kind: 'sold', yuan: now.takings })
  // Parts appearing as a phone goes is a teardown; a screw set appearing as cash goes, a purchase.
  else if (gained('phone') < 0 && gained('oled') > 0) game.announce({ kind: 'dismantled' })
  else if (yuan < 0 && gained('screws') > 0) game.announce({ kind: 'bought', yuan: -yuan })
})

// The store also notifies when the candidate changes; only a new exchange is a remark made.
let said = retort.last
let robberies = retort.robberies
retort.subscribe(() => {
  if (retort.last !== said) game.announce({ kind: 'remarked' })
  said = retort.last
  if (retort.robberies > robberies) game.announce({ kind: 'stole', item: 'phone' })
  robberies = retort.robberies
})

let charged = ledger.notice?.id ?? 0
ledger.subscribe(() => {
  const notice = ledger.notice
  if (!notice || notice.id === charged) return
  charged = notice.id
  game.announce({ kind: 'charged', text: notice.text, points: notice.points })
})

// Survey changes also notify. Only a new shot can replace the current blast.
let spoken = audience.speech?.id
audience.subscribe(() => {
  const line = audience.speech
  if (!line || line.id === spoken) return
  spoken = line.id
  const beam = audience.beamTime(line.at)
  if (beam === null) return
  const offset = beam === 0 ? RAILGUN.charge : 0
  game.announce({
    kind: 'railgun',
    lead: offset ? 0 : saying(line.text),
    offset,
    duration: RAILGUN.charge - offset + airtime(),
    streetLevel: 0,
  })
})
