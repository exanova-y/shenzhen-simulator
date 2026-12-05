import { useEffect, useState, useSyncExternalStore } from 'react'
import './pockets.css'
import { physical } from './scene/keyboard.ts'
import { custody, PRICE } from './street/custody.ts'

const STEAL = 'KeyG'
const SELL = 'KeyR'
const LOOK = 'KeyI'
const SHOWN = 3000 // ms a sale's takings stay on the page

const yuan = (n: number) => `¥${n.toLocaleString('en-US')}`

/**
 * What can be done with what is within reach, and what is in the walker's
 * pockets: next to Jensen, take his card (G); at a shop window, sell it (R);
 * I opens and closes the inventory.
 */
export function Pockets() {
  const { holdings, canSteal, canSell } = useSyncExternalStore(
    custody.subscribe,
    () => custody.situation,
  )
  const [open, setOpen] = useState(false)
  // Clock of the last sale, so its takings show briefly.
  const [sold, setSold] = useState(0)

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey) return
      if (event.target instanceof HTMLInputElement) return
      const key = physical(event)
      if (key === STEAL) custody.steal()
      else if (key === SELL && custody.sell()) setSold(Date.now())
      else if (key === LOOK) setOpen((shown) => !shown)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])

  useEffect(() => {
    if (!sold) return
    const timer = setTimeout(() => setSold(0), SHOWN)
    return () => clearTimeout(timer)
  }, [sold])

  const sell = () => custody.sell() && setSold(Date.now())
  return (
    <>
      <div className="pockets">
        {canSteal && (
          <button className="remark" onClick={() => custody.steal()}>
            Steal Jensen’s GPU <kbd>G</kbd>
          </button>
        )}
        {canSell && (
          <button className="remark" onClick={sell}>
            Resell the GPU for {yuan(PRICE)} <kbd>R</kbd>
          </button>
        )}
        {sold > 0 && (
          <output className="answer" aria-live="polite">
            Sold, no questions asked <strong>+{yuan(PRICE)}</strong>
          </output>
        )}
      </div>
      {open && (
        <aside className="inventory" aria-label="Inventory">
          <h2>
            Inventory <kbd>I</kbd>
          </h2>
          <ul>
            {holdings.gpus > 0 && <li>Graphics card (Jensen’s) × {holdings.gpus}</li>}
            {holdings.yuan > 0 && <li>Cash {yuan(holdings.yuan)}</li>}
            {holdings.gpus === 0 && holdings.yuan === 0 && <li className="empty">Empty</li>}
          </ul>
        </aside>
      )}
    </>
  )
}
