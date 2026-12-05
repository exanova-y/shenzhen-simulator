import { useEffect, useState, useSyncExternalStore } from 'react'
import { game } from './gameController.ts'
import { useSalience } from './useSalience.ts'
import { ledger } from './street/irresponsibilityScore.ts'

const SHOWN = 3000 // ms a notice stays on the page

const signed = (points: number) => (points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '±0')

/** The walker's irresponsibility score, always in the top-left corner. */
export function IrresponsibilityScore() {
  const points = useSyncExternalStore(ledger.subscribe, () => ledger.shown)
  return (
    <output className="conduct" aria-live="polite">
      irresponsibility score <strong>{points}/100</strong>
    </output>
  )
}

/** The game's last worded announcement (gameController.ts): what the walker was just charged for and what it added to the score, at the bottom of the page. */
export function Notice() {
  const notice = useSyncExternalStore(game.subscribe, () => game.notice)
  // The id whose time on the page is up; a newer notice shows afresh.
  const [faded, setFaded] = useState(0)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setFaded(notice.id), SHOWN)
    return () => clearTimeout(timer)
  }, [notice])

  const shown = useSalience('notice', !!notice && notice.id !== faded)
  if (!notice || !shown) return null
  return (
    <output className="notice" aria-live="polite">
      {notice.text} <strong>{signed(notice.points)}</strong>
    </output>
  )
}
