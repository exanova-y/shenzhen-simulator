import { useEffect, useState, useSyncExternalStore } from 'react'
import { ledger } from './street/conduct.ts'

const SHOWN = 3000 // ms a notice stays on the page

const signed = (points: number) => (points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '±0')

/** What the walker was just charged for and what it added to the score, at the bottom of the page. */
export function Notice() {
  const notice = useSyncExternalStore(ledger.subscribe, () => ledger.notice)
  // The id whose time on the page is up; a newer notice shows afresh.
  const [faded, setFaded] = useState(0)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setFaded(notice.id), SHOWN)
    return () => clearTimeout(timer)
  }, [notice])

  if (!notice || notice.id === faded) return null
  return (
    <output className="notice" aria-live="polite">
      {notice.text} <strong>{signed(notice.points)}</strong>
    </output>
  )
}
