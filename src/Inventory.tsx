import { useEffect, useSyncExternalStore } from 'react'
import { Glyph } from './InventoryIcons.tsx'
import { useListen } from './listen.ts'
import { useSalience } from './useSalience.ts'
import { physical } from './scene/keyboard.ts'
import './inventory.css'
import { custody } from './street/jensenAwareness.ts'
import { hand, slots, SLOTS } from './street/hand.ts'
import { NAMES } from './street/economics.ts'

const SHOWN = 3000 // ms a sale's takings stay on the page
const DIGITS = Array.from({ length: SLOTS }, (_, i) => `Digit${i + 1}`)

const yuan = (n: number) => `¥${n.toLocaleString('en-US')}`

/**
 * What is in the walker's pockets: a hotbar of SLOTS slots along the bottom of
 * the screen, one per kind of thing carried, the one in hand outlined; and a
 * sale's takings for a moment above it. 1–8 or the wheel pick the slot in hand
 * (hand.ts). Stealing, dealing and taking apart are offered at the crosshair (Reticle.tsx).
 */
export function Pockets() {
  const { holdings } = useSyncExternalStore(custody.subscribe, () => custody.situation)
  const selected = useSyncExternalStore(hand.subscribe, () => hand.slot)
  // Each sale announced shows its takings, then lets them go.
  const sale = useListen('sold', SHOWN).news
  const shown = useSalience('sale', sale !== null)

  // Bubble phase: the crosshair's numbered choices (Reticle.tsx) take 1–4 first while offered.
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.target instanceof HTMLInputElement) return
      const k = DIGITS.indexOf(physical(event))
      if (k >= 0) hand.select(k)
    }
    const wheel = (event: WheelEvent) => {
      if (event.deltaY !== 0) hand.select(hand.slot + Math.sign(event.deltaY))
    }
    window.addEventListener('keydown', press)
    window.addEventListener('wheel', wheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('wheel', wheel)
    }
  }, [])

  const filled = slots(holdings.stock)
  const carried = filled.filter((item) => item !== undefined)
  const summary = carried.map((item) => `${NAMES[item]} × ${holdings.stock[item]}`).join(', ')
  return (
    <>
      <div className="pockets">
        {shown && sale && (
          <output className="answer" aria-live="polite">
            Sold, no questions asked <strong>+{yuan(sale.yuan)}</strong>
          </output>
        )}
      </div>
      <ul className="inventory" aria-label={`Inventory: ${summary || 'empty'}`}>
        {filled.map((item, i) => (
          <li
            key={i}
            className={[item && 'full', i === selected && 'held'].filter(Boolean).join(' ')}
            title={item && NAMES[item]}
            aria-current={i === selected || undefined}
          >
            <span className="key">{i + 1}</span>
            {item && <Glyph item={item} />}
            {item && holdings.stock[item] > 1 && (
              <span className="count">×{holdings.stock[item]}</span>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
