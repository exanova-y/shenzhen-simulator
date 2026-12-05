import { useSyncExternalStore } from 'react'
import './totalCash.css'
import { useListen } from './listen.ts'
import { custody } from './street/jensenAwareness.ts'

/**
 * The walker's cash in yuan, always in the top-left corner. It grows when stolen
 * goods are sold and shrinks when tools are bought; each sale announced replays
 * the pulse.
 */
export function Wallet() {
  const { holdings } = useSyncExternalStore(custody.subscribe, () => custody.situation)
  const sales = useListen('sold').nth
  return (
    <output className="wallet" aria-live="polite" aria-label="Cash in yuan">
      <span className="currency">¥</span>
      <strong key={sales} className={sales === 0 ? undefined : 'gained'}>
        {holdings.yuan.toLocaleString('en-US')}
      </strong>
      <small>元</small>
    </output>
  )
}
