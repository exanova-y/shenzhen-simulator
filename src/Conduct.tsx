import { useSyncExternalStore } from 'react'
import { ledger } from './street/conduct.ts'

/** The walker's irresponsibility score, always in the top-left corner. */
export function Conduct() {
  const points = useSyncExternalStore(ledger.subscribe, () => ledger.shown)
  return (
    <output className="conduct" aria-live="polite">
      irresponsibility score <strong>{points}/100</strong>
    </output>
  )
}
